"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Code2, Heading2, Heading3, ImagePlus, Italic,
  Link2, List, ListOrdered, Minus, Quote, Redo2, Strikethrough, Underline, Undo2, Unlink,
} from "lucide-react";
import { MediaPicker } from "./media-picker";

const FONT_SIZES = ["", "13px", "14px", "15px", "16px", "18px", "20px", "24px", "28px", "32px"];

function Tool({ title, active, disabled, onClick, children }: {
  title: string; active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors disabled:opacity-30 ${
        active ? "bg-gold-ghost text-gold" : "text-mist hover:bg-surface-hi hover:text-chalk"
      }`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-rim" aria-hidden />;

function Toolbar({ editor, source, onToggleSource, onImage }: {
  editor: Editor; source: boolean; onToggleSource: () => void; onImage: () => void;
}) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"),
      left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }),
      right: e.isActive({ textAlign: "right" }), justify: e.isActive({ textAlign: "justify" }),
      fontSize: (e.getAttributes("textStyle").fontSize as string | undefined) ?? "",
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();
  const off = source;

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Địa chỉ liên kết (để trống để bỏ liên kết)", prev ?? "https://");
    if (url === null) return;
    if (url.trim() === "") c().extendMarkRange("link").unsetLink().run();
    else c().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-rim bg-void/90 px-2.5 py-2" role="toolbar" aria-label="Định dạng">
      <Tool title="Hoàn tác" disabled={off || !s.canUndo} onClick={() => c().undo().run()}><Undo2 className="h-3.5 w-3.5" /></Tool>
      <Tool title="Làm lại" disabled={off || !s.canRedo} onClick={() => c().redo().run()}><Redo2 className="h-3.5 w-3.5" /></Tool>
      <Sep />
      <select
        aria-label="Cỡ chữ"
        disabled={off}
        value={s.fontSize}
        onChange={(e) => (e.target.value ? c().setFontSize(e.target.value).run() : c().unsetFontSize().run())}
        className="h-7 bg-transparent px-1 text-xs text-mist outline-none [&>option]:bg-surface"
      >
        {FONT_SIZES.map((f) => <option key={f} value={f}>{f || "Cỡ chữ"}</option>)}
      </select>
      <Tool title="Tiêu đề 2" active={s.h2} disabled={off} onClick={() => c().toggleHeading({ level: 2 }).run()}><Heading2 className="h-3.5 w-3.5" /></Tool>
      <Tool title="Tiêu đề 3" active={s.h3} disabled={off} onClick={() => c().toggleHeading({ level: 3 }).run()}><Heading3 className="h-3.5 w-3.5" /></Tool>
      <Sep />
      <Tool title="Đậm" active={s.bold} disabled={off} onClick={() => c().toggleBold().run()}><Bold className="h-3.5 w-3.5" /></Tool>
      <Tool title="Nghiêng" active={s.italic} disabled={off} onClick={() => c().toggleItalic().run()}><Italic className="h-3.5 w-3.5" /></Tool>
      <Tool title="Gạch chân" active={s.underline} disabled={off} onClick={() => c().toggleUnderline().run()}><Underline className="h-3.5 w-3.5" /></Tool>
      <Tool title="Gạch ngang" active={s.strike} disabled={off} onClick={() => c().toggleStrike().run()}><Strikethrough className="h-3.5 w-3.5" /></Tool>
      <Sep />
      <Tool title="Căn trái" active={s.left} disabled={off} onClick={() => c().setTextAlign("left").run()}><AlignLeft className="h-3.5 w-3.5" /></Tool>
      <Tool title="Căn giữa" active={s.center} disabled={off} onClick={() => c().setTextAlign("center").run()}><AlignCenter className="h-3.5 w-3.5" /></Tool>
      <Tool title="Căn phải" active={s.right} disabled={off} onClick={() => c().setTextAlign("right").run()}><AlignRight className="h-3.5 w-3.5" /></Tool>
      <Tool title="Căn đều" active={s.justify} disabled={off} onClick={() => c().setTextAlign("justify").run()}><AlignJustify className="h-3.5 w-3.5" /></Tool>
      <Sep />
      <Tool title="Danh sách chấm" active={s.ul} disabled={off} onClick={() => c().toggleBulletList().run()}><List className="h-3.5 w-3.5" /></Tool>
      <Tool title="Danh sách số" active={s.ol} disabled={off} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="h-3.5 w-3.5" /></Tool>
      <Tool title="Trích dẫn" active={s.quote} disabled={off} onClick={() => c().toggleBlockquote().run()}><Quote className="h-3.5 w-3.5" /></Tool>
      <Tool title="Đường kẻ ngang" disabled={off} onClick={() => c().setHorizontalRule().run()}><Minus className="h-3.5 w-3.5" /></Tool>
      <Sep />
      <Tool title="Chèn liên kết" active={s.link} disabled={off} onClick={setLink}><Link2 className="h-3.5 w-3.5" /></Tool>
      <Tool title="Bỏ liên kết" disabled={off || !s.link} onClick={() => c().unsetLink().run()}><Unlink className="h-3.5 w-3.5" /></Tool>
      <Tool title="Chèn ảnh từ thư viện" disabled={off} onClick={onImage}><ImagePlus className="h-3.5 w-3.5" /></Tool>
      <span className="ml-auto" />
      <Tool title={source ? "Quay lại trình soạn" : "Sửa mã HTML"} active={source} onClick={onToggleSource}><Code2 className="h-3.5 w-3.5" /></Tool>
    </div>
  );
}

/**
 * HTML rich text editor (TipTap). Reports edits via onChange and safely syncs
 * programmatic external `value` replacements (e.g., AI quick translation drafts).
 */
export function RichEditor({ value, onChange, placeholder = "Nhập nội dung…", minHeight = 320 }: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}) {
  const [source, setSource] = useState(false);
  const [picker, setPicker] = useState(false);
  const lastEmittedRef = useRef(value);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener", target: null } } }),
      Image,
      TextStyleKit.configure({ backgroundColor: false, color: false, fontFamily: false, lineHeight: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "rich-content admin-rich max-w-none px-4 py-3 text-sm text-chalk outline-none",
        style: `min-height:${minHeight}px`,
        "aria-label": placeholder,
      },
    },
    onUpdate: ({ editor: e }) => {
      const out = e.isEmpty ? "" : e.getHTML();
      lastEmittedRef.current = out;
      onChange(out);
    },
  });

  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    if (!editor || editor.isDestroyed) return;
    lastEmittedRef.current = value;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (current !== value) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [value, editor]);

  const toggleSource = () => {
    if (!editor) return;
    if (source) {
      lastEmittedRef.current = value;
      editor.commands.setContent(value || "", { emitUpdate: true });
    }
    setSource(!source);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-rim bg-void transition-colors focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/20">
      {editor ? (
        <Toolbar editor={editor} source={source} onToggleSource={toggleSource} onImage={() => setPicker(true)} />
      ) : (
        <div className="h-10 border-b border-rim" />
      )}
      {source ? (
        <textarea
          value={value}
          onChange={(e) => {
            lastEmittedRef.current = e.target.value;
            onChange(e.target.value);
          }}
          spellCheck={false}
          aria-label="Mã HTML"
          className="block w-full resize-y bg-void px-4 py-3 font-mono text-xs text-mist outline-none"
          style={{ minHeight }}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      <MediaPicker
        open={picker}
        onClose={() => setPicker(false)}
        multiple
        onSelect={(items) => {
          if (!editor) return;
          let chain = editor.chain().focus();
          for (const m of items) chain = chain.setImage({ src: m.url, alt: m.altText ?? "" });
          chain.run();
        }}
      />
    </div>
  );
}
