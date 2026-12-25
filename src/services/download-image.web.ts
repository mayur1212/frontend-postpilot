import { client } from "./api";

export async function downloadImage(path: string) {
  const { data } = await client.get<Blob>(path.replace(/^\/api/, ""), { responseType: "blob" });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = `postpilot-image.${data.type === "image/jpeg" ? "jpg" : "png"}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return "Image download started.";
}
