import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { isAxiosError } from "axios";
import { PostImage } from "@/components/post";
import { Body, Button, Card, Empty, Field, Heading, Notice, Screen, SectionTitle } from "@/components/ui";
import { useAction } from "@/hooks/async";
import { downloadImage } from "@/services/download-image";
import { apiError } from "@/services/api";
import { aiApi } from "@/services/postpilot";
import { composerActions, useAppDispatch, useAppSelector } from "@/store";

export default function ImageEditor() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const draft = useAppSelector((state) => state.composer);
  const dispatch = useAppDispatch();
  const [saved, setSaved] = useState("");
  const [busyLabel, setBusyLabel] = useState<"generate" | "download" | null>(null);
  const action = useAction();
  const regenerate = !!draft.imageId;
  const back = () => router.canGoBack() ? router.back() : router.replace("/create");
  if (!draft.title) return <Screen>
    <Heading title="Post image" back={back} />
    <Empty title="Create your post first" action={<Button label="Open content editor" onPress={() => router.replace("/create")} />} />
  </Screen>;
  return <Screen>
    <Heading title="Post image" subtitle="Generate a visual to match your content, or continue with text only." back={back} />
    <Card>
      <Field label="Image prompt" value={draft.imagePrompt} multiline maxLength={1800}
        onChangeText={(imagePrompt) => dispatch(composerActions.change({ imagePrompt }))} />
      <Button label={regenerate ? "Regenerate image" : "Generate image"} icon="sparkles-outline"
        busy={busyLabel === "generate"} disabled={action.busy} onPress={() => void action.run(async () => {
          if (!draft.imagePrompt.trim()) throw new Error("Enter a description for the image.");
          setSaved("");
          setBusyLabel("generate");
          try {
            const { imagePrompt, title, description } = draft;
            const generated = await aiApi.image({ imagePrompt, title, description }, regenerate);
            if (__DEV__) console.info("[PostPilot image] generation completed", { imageId: generated.imageId });
            dispatch(composerActions.change(generated));
          } catch (failure) {
            if (__DEV__) console.error("[PostPilot image] generation failed", {
              status: isAxiosError(failure) ? failure.response?.status : undefined,
              code: isAxiosError(failure) ? failure.response?.data?.error?.code || failure.code : undefined,
              message: apiError(failure),
            });
            throw failure;
          } finally { setBusyLabel(null); }
        })} />
      {busyLabel === "generate" && <Body subtle>Image generation can take up to three minutes.</Body>}
      <Notice message={action.error} /><Notice message={saved} kind="success" />
    </Card>
    {!!draft.imageUrl && <Card>
      <SectionTitle>Image preview</SectionTitle>
      <PostImage key={draft.imageUrl} path={draft.imageUrl} />
      <Button label="Download image" variant="secondary" icon="download-outline" disabled={action.busy}
        busy={busyLabel === "download"} onPress={() => void action.run(async () => {
          if (!draft.imageUrl) return;
          setBusyLabel("download");
          try {
            setSaved(await downloadImage(draft.imageUrl));
          } catch (failure) {
            if (__DEV__) console.error("[PostPilot image] download failed", {
              status: isAxiosError(failure) ? failure.response?.status : undefined,
              code: isAxiosError(failure) ? failure.response?.data?.error?.code || failure.code : undefined,
              message: apiError(failure),
            });
            throw failure;
          } finally { setBusyLabel(null); }
        })} />
    </Card>}
    <Button label="Preview post" icon="arrow-forward" disabled={action.busy} onPress={() => { if (from === "preview" && router.canGoBack()) router.back(); else router.push("/preview"); }} />
  </Screen>;
}
