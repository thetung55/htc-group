export type ExternalVideo = {
  provider: "YouTube" | "Facebook";
  url: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
};

/** Resolve supported public video links without requesting arbitrary URLs from a server. */
export function getExternalVideo(value: string | null | undefined): ExternalVideo | null {
  if (!value || value.trim().length > 2048) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return null;

  const path = url.pathname.replace(/\/+$/, "");
  const host = url.hostname;
  if (["youtu.be", "youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
    const id = host === "youtu.be"
      ? path.slice(1)
      : path === "/watch"
        ? url.searchParams.getAll("v").join(",")
        : path.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})$/)?.[1];
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
    return {
      provider: "YouTube",
      url: url.href,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }

  const facebookHost = ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com"].includes(host);
  const shareLink = (host === "fb.watch" && /^\/[A-Za-z0-9_-]+$/.test(path))
    || (facebookHost && /^\/share\/(?:v|r|p)\/[A-Za-z0-9_-]+$/.test(path));
  const directLink = facebookHost && (
    (["/watch", "/video.php"].includes(path) && /^[0-9]+$/.test(url.searchParams.getAll("v").join(",")))
    || /^\/(?:reel|videos)\/[0-9]+$/.test(path)
    || /^\/[^/]+\/videos\/(?:[A-Za-z0-9_-]+\/)?[0-9]+$/.test(path)
    || /^\/[^/]+\/posts\/[A-Za-z0-9_-]+$/.test(path)
  );
  if (!shareLink && !directLink) return null;
  return {
    provider: "Facebook",
    url: url.href,
    embedUrl: directLink ? `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false&autoplay=true&width=800` : null,
    thumbnailUrl: null,
  };
}
