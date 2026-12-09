"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Languages, Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiErrorText, extractErrorMessage } from "@/lib/error";
import { translationAdmin, type TranslationResource } from "@/services/content-admin.service";

export interface TranslationFieldPair {
  sourceKey: string;
  targetKey: string;
  sourceValue: string;
  targetValue: string;
}

interface UseQuickTranslateOptions {
  resource: TranslationResource;
  id?: string | null;
  getPairs: () => TranslationFieldPair[];
  applyFields: (translated: Record<string, string>) => void;
  onApplied?: (translated: Record<string, string>) => void;
}

/**
 * Shared client orchestration for AI quick-translation preview in admin forms.
 * - Never writes to the database; only populates local form drafts.
 * - `translateMissing()` sends only non-empty source fields whose target `*En` field is empty.
 * - `retranslateField()` / `retranslateFields()` re-translates selected field(s) and overwrites only those targets.
 * - Discards stale responses if the Vietnamese source value changed or a newer request superseded the field.
 */
export function useQuickTranslate({
  resource,
  id = null,
  getPairs,
  applyFields,
  onApplied,
}: UseQuickTranslateOptions) {
  const [busyAll, setBusyAll] = useState(false);
  const [busyFields, setBusyFields] = useState<ReadonlySet<string>>(() => new Set());

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const latestGetPairsRef = useRef(getPairs);
  const latestApplyRef = useRef(applyFields);
  const latestOnAppliedRef = useRef(onApplied);

  useEffect(() => {
    latestGetPairsRef.current = getPairs;
    latestApplyRef.current = applyFields;
    latestOnAppliedRef.current = onApplied;
  });

  const seqRef = useRef(0);
  const targetSeqRef = useRef<Map<string, number>>(new Map());

  const runPreview = useCallback(
    async (
      selected: TranslationFieldPair[],
      singleFieldKey: string | null,
    ) => {
      const payload: Record<string, string> = {};
      const snapshot = new Map<string, TranslationFieldPair>();
      const mySeq = ++seqRef.current;

      for (const pair of selected) {
        if (!pair.sourceValue.trim()) continue;
        payload[pair.sourceKey] = pair.sourceValue;
        snapshot.set(pair.targetKey, pair);
        targetSeqRef.current.set(pair.targetKey, mySeq);
      }

      if (Object.keys(payload).length === 0) return;

      if (singleFieldKey) {
        setBusyFields((prev) => {
          const next = new Set(prev);
          next.add(singleFieldKey);
          return next;
        });
      } else {
        setBusyAll(true);
      }

      try {
        const res = await translationAdmin.preview({
          resource,
          id: id ?? null,
          fields: payload,
        });

        if (!mountedRef.current) return;

        if (!res.success) {
          toast.error(apiErrorText(res));
          return;
        }

        const returned = res.data?.fields ?? {};
        const liveByTarget = new Map(
          latestGetPairsRef.current().map((p) => [p.targetKey, p]),
        );

        const accepted: Record<string, string> = {};
        let discarded = 0;

        for (const [targetKey, sentPair] of snapshot.entries()) {
          if (targetSeqRef.current.get(targetKey) !== mySeq) {
            discarded++;
            continue;
          }
          const draft = returned[targetKey];
          if (typeof draft !== "string") continue;

          const live = liveByTarget.get(targetKey);
          if (!live || live.sourceValue !== sentPair.sourceValue || live.targetValue !== sentPair.targetValue) {
            discarded++;
            continue;
          }
          accepted[targetKey] = draft;
        }

        const appliedCount = Object.keys(accepted).length;
        if (appliedCount > 0) {
          latestApplyRef.current(accepted);
          latestOnAppliedRef.current?.(accepted);
          toast.success(
            discarded > 0
              ? "Đã điền bản nháp cho các trường chưa thay đổi"
              : "Đã điền bản nháp tiếng Anh — hãy kiểm tra lại trước khi lưu",
          );
        } else if (discarded > 0) {
          toast("Đã bỏ qua bản dịch cũ vì dữ liệu biểu mẫu đã thay đổi");
        }
      } catch (err) {
        if (!mountedRef.current) return;
        toast.error(extractErrorMessage(err));
      } finally {
        if (!mountedRef.current) return;
        if (singleFieldKey) {
          setBusyFields((prev) => {
            if (!prev.has(singleFieldKey)) return prev;
            const next = new Set(prev);
            next.delete(singleFieldKey);
            return next;
          });
        } else {
          setBusyAll(false);
        }
      }
    },
    [resource, id],
  );

  const translateMissing = useCallback(async () => {
    const pairs = latestGetPairsRef.current();
    const withSource = pairs.filter((p) => p.sourceValue.trim().length > 0);
    if (withSource.length === 0) {
      toast.error("Vui lòng nhập nội dung tiếng Việt trước khi dịch");
      return;
    }
    const missing = withSource.filter((p) => p.targetValue.trim().length === 0);
    if (missing.length === 0) {
      toast("Tất cả trường tiếng Anh đã có nội dung. Dùng nút Dịch lại ở từng trường nếu muốn dịch đè.");
      return;
    }
    await runPreview(missing, null);
  }, [runPreview]);

  const retranslateFields = useCallback(
    async (sourceKeys: string[], busyTag?: string) => {
      const pairs = latestGetPairsRef.current();
      const wanted = new Set(sourceKeys);
      const selected = pairs.filter((p) => wanted.has(p.sourceKey) && p.sourceValue.trim().length > 0);
      if (selected.length === 0) {
        toast.error("Chưa có nội dung tiếng Việt ở trường này để dịch");
        return;
      }
      await runPreview(selected, busyTag ?? sourceKeys[0]);
    },
    [runPreview],
  );

  const retranslateField = useCallback(
    async (sourceKey: string) => {
      await retranslateFields([sourceKey], sourceKey);
    },
    [retranslateFields],
  );

  const pairs = getPairs();
  const hasAnySource = pairs.some((p) => p.sourceValue.trim().length > 0);
  const translatingField = busyFields.size > 0 ? Array.from(busyFields)[0] : null;
  const isFieldTranslating = (key: string) => busyFields.has(key);

  return {
    translating: busyAll,
    translatingField,
    isFieldTranslating,
    hasAnySource,
    translateMissing,
    retranslateField,
    retranslateFields,
  };
}

export function TranslateAllButton({
  loading,
  disabled,
  onClick,
}: {
  loading: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
      {loading ? "Đang dịch…" : "Dịch sang tiếng Anh"}
    </Button>
  );
}

export function RetranslateFieldButton({
  fieldLabel,
  loading,
  disabled,
  onClick,
}: {
  fieldLabel: string;
  loading: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Dịch lại ${fieldLabel}`}
      disabled={disabled || loading}
      onClick={onClick}
      className="inline-flex items-center gap-1 text-[11px] font-medium text-gold transition-colors hover:text-gold-hi disabled:cursor-not-allowed disabled:opacity-40"
    >
      {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCw className="h-3 w-3" />}
      <span>{loading ? "Đang dịch…" : "Dịch lại"}</span>
    </button>
  );
}
