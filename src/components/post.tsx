import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { color, radius } from "@/constants/theme";
import { client, isWeb, mediaHeaders, mediaUri } from "@/services/api";
import { isAxiosError } from "axios";
import type { GeneratedContent, Post, PostStatus } from "@/types/api";
import { formatDate } from "@/utils/date";
import { initials, splitTags } from "@/utils/forms";
import { Body, Button, Card, Field, Icon, SectionTitle, StatusBadge, layout } from "./ui";

export function Avatar({ name }: { name: string }) {
  return <View style={styles.av}><Text style={styles.avText}>{initials(name) || "P"}</Text></View>;
}

export function PostImage({ path, thumbnail }: { path: string | null; thumbnail?: boolean }) {
  const [webImage, setWebImage] = useState<{ path: string; uri: string }>();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!isWeb || !path) return;
    const controller = new AbortController();
    let uri: string | undefined;
    void client.get<Blob>(path.replace(/^\/api/, ""), { responseType: "blob", signal: controller.signal })
      .then(({ data, headers, status }) => {
        if (controller.signal.aborted) return;
        if (__DEV__) console.info("[PostPilot image] media response received", {
          path, status, contentType: headers["content-type"], blobType: data.type, bytes: data.size,
        });
        uri = URL.createObjectURL(data);
        setWebImage({ path, uri });
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return;
        setError(path);
        if (__DEV__) {
          if (isAxiosError(failure)) {
            console.error("[PostPilot image] media request failed", {
              path, status: failure.response?.status, code: failure.code,
              message: failure.response?.data?.error?.message || failure.message,
            });
          } else {
            console.error("[PostPilot image] media request failed", {
              path, message: failure instanceof Error ? failure.message : String(failure),
            });
          }
        }
      });
    return () => {
      controller.abort();
      if (uri) URL.revokeObjectURL(uri);
    };
  }, [path]);
  const source = path && (isWeb
    ? (webImage?.path === path ? { uri: webImage.uri } : null)
    : { uri: mediaUri(path), headers: mediaHeaders() });
  return <View style={[styles.image, thumbnail && styles.thumb]}>
    {source && error !== path ? (
      <Image source={source} accessibilityLabel="Post image" style={StyleSheet.absoluteFill}
        cachePolicy="none" contentFit="cover" onError={(event) => {
          setError(path);
          if (__DEV__) console.error("[PostPilot image] browser failed to decode media response", {
            path, message: event.error,
          });
        }} />
    ) : <Icon name={path && error === path ? "alert-circle-outline" : "image-outline"}
      size={thumbnail ? 21 : 34} tint={color.muted} />}
    {!!path && error === path && !thumbnail && <Body subtle>Image unavailable.</Body>}
  </View>;
}

export function ContentFields({ value, change }: {
  value: Pick<GeneratedContent, "title" | "description" | "callToAction" | "hashtags">;
  change: (value: Partial<GeneratedContent>) => void;
}) {
  const [tags, setTags] = useState(value.hashtags.join(", "));
  return <>
    <Field label="Title" value={value.title} maxLength={180} onChangeText={(title) => change({ title })} />
    <Field label="Description" multiline value={value.description} maxLength={3500} onChangeText={(description) => change({ description })} />
    <Field label="Call to action" value={value.callToAction} maxLength={300} onChangeText={(callToAction) => change({ callToAction })} />
    <Field label="Hashtags" value={tags} onChangeText={(text) => { setTags(text); change({ hashtags: splitTags(text) }); }}
      placeholder="#one, #two" autoCapitalize="none" />
  </>;
}

export function PostPreview({ businessName, title, description, callToAction, hashtags, imageUrl, status }: {
  businessName: string; title: string; description: string; callToAction: string;
  hashtags: string[]; imageUrl: string | null; status?: PostStatus;
}) {
  return <Card>
    <View style={layout.between}><View style={[layout.row, layout.flex]}>
      <Avatar name={businessName} /><View style={layout.flex}><SectionTitle>{businessName}</SectionTitle></View>
    </View>{status && <StatusBadge status={status} />}</View>
    {imageUrl ? <PostImage key={imageUrl} path={imageUrl} /> : null}
    <SectionTitle>{title || "Untitled post"}</SectionTitle>
    {!!description && <Body>{description}</Body>}
    {!!callToAction && <Text style={styles.cta}>{callToAction}</Text>}
    {!!hashtags.length && <Text style={styles.tags}>{hashtags.map((tag) => tag.startsWith("#") ? tag : `#${tag}`).join("  ")}</Text>}
  </Card>;
}

export function PostCard({ post, onOpen }: { post: Post; onOpen: () => void }) {
  return <Card>
    <View style={layout.row}><PostImage path={post.imageUrl} thumbnail /><View style={layout.flex}>
      <Text style={styles.postTitle} numberOfLines={2}>{post.title}</Text>
      <Text style={styles.summary} numberOfLines={2}>{post.description}</Text>
    </View></View>
    <View style={layout.between}>
      <StatusBadge status={post.status} />
      {post.nextRunAt ? <Body subtle>{formatDate(post.nextRunAt, post.scheduleTimezone ?? undefined)}</Body> : null}
    </View>
    <Button variant="secondary" icon="arrow-forward" label="View post" onPress={onOpen} />
  </Card>;
}

const styles = StyleSheet.create({
  av: { width: 42, height: 42, borderRadius: 14, backgroundColor: color.lavender, alignItems: "center", justifyContent: "center" },
  avText: { color: color.primaryDark, fontWeight: "800", fontSize: 15 },
  image: { width: "100%", aspectRatio: 1.34, borderRadius: radius.small, overflow: "hidden",
    backgroundColor: color.lavender, alignItems: "center", justifyContent: "center", gap: 6 },
  thumb: { width: 66, height: 66, flexShrink: 0, aspectRatio: 1 },
  postTitle: { fontSize: 16, fontWeight: "700", color: color.ink },
  summary: { color: color.muted, fontSize: 13, marginTop: 4, lineHeight: 19 },
  cta: { color: color.primaryDark, fontSize: 15, fontWeight: "700" },
  tags: { color: color.primaryDark, fontSize: 13, lineHeight: 20 },
});
