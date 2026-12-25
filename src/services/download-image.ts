import { randomUUID } from "expo-crypto";
import { File, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";
import { Platform } from "react-native";
import { client, mediaHeaders, mediaUri } from "./api";

export async function downloadImage(path: string) {
  if (Platform.OS === "web") {
    const { data, headers } = await client.get<Blob>(path.replace(/^\/api/, ""), { responseType: "blob" });
    const extension = headers["content-type"] === "image/jpeg" ? "jpg" : "png";
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `postpilot-image.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return "Image downloaded.";
  }
  if (Platform.OS === "ios" || Number(Platform.Version) < 29) {
    const permission = await requestPermissionsAsync(true, ["photo"]);
    if (!permission.granted) throw new Error("Allow PostPilot to add photos in your device settings, then try again.");
  }
  const { headers } = await client.head(path.replace(/^\/api/, ""));
  const extension = headers["content-type"] === "image/jpeg" ? "jpg" : "png";
  const file = new File(Paths.cache, `postpilot-${randomUUID()}.${extension}`);
  try {
    await File.downloadFileAsync(mediaUri(path), file, { headers: mediaHeaders() });
    await Asset.create(file.uri);
    return "Saved to your photo library.";
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // The OS can clear this temporary file later.
    }
  }
}
