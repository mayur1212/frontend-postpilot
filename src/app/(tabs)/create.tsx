import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { ContentFields } from "@/components/post";
import { Body, Button, Card, Confirm, Dropdown, Field, Heading, Notice, Screen, SectionTitle, layout } from "@/components/ui";
import { contentCategories, writingStyles } from "@/constants/theme";
import { useAction } from "@/hooks/async";
import { aiApi } from "@/services/postpilot";
import { composerActions, saveComposer, useAppDispatch, useAppSelector } from "@/store";
import { checkContent } from "@/utils/forms";

export default function Create() {
  const draft = useAppSelector((state) => state.composer);
  const dispatch = useAppDispatch();
  const [outputVersion, setOutputVersion] = useState(0);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  const change = (value: Parameters<typeof composerActions.change>[0]) => {
    dispatch(composerActions.change(value));
    setMessage("");
  };
  const haveContent = !!(draft.title || draft.description || draft.callToAction);
  const canStartNew = Boolean(draft.id || haveContent || draft.topic);
  function generate() {
    void action.run(async () => {
      const topic = draft.topic.trim() || (haveContent ? draft.title.trim() : "");
      if (!topic) throw new Error("Enter a topic or content idea.");
      const { contentCategory, writingStyle, additionalInstructions, title, description, callToAction } = draft;
      const generated = await aiApi.content({
        topic, contentCategory, writingStyle, additionalInstructions,
        ...(haveContent && title.trim() && description.trim() && callToAction.trim()
          ? { previous: { title, description, callToAction } } : {}),
      }, haveContent);
      change({ ...generated, imageId: null, imageUrl: null });
      setOutputVersion((version) => version + 1);
    });
  }
  function moveToImage() {
    void action.run(async () => { checkContent(draft); router.push("/image"); });
  }
  function startNew() {
    dispatch(composerActions.reset());
    action.setError(null);
    setMessage("");
    setConfirm(false);
  }
  return <Screen>
    <Heading title={draft.id ? "Edit post content" : "Create a post"} subtitle="Write a draft with AI and refine it before publishing." />
    <Card>
      <SectionTitle>Content brief</SectionTitle>
      <Field label="Topic or idea" value={draft.topic} onChangeText={(topic) => change({ topic })} maxLength={240}
        placeholder="What should this post be about?" />
      <Dropdown label="Content category" value={draft.contentCategory} values={contentCategories}
        onChange={(contentCategory) => change({ contentCategory })} />
      <Dropdown label="Writing style" value={draft.writingStyle} values={writingStyles} onChange={(writingStyle) => change({ writingStyle })} />
      <Field label="Additional instructions" value={draft.additionalInstructions} multiline maxLength={1400}
        onChangeText={(additionalInstructions) => change({ additionalInstructions })}
        placeholder="Include details you want the AI to mention" />
      <Notice message={action.error} />
      <Button label={haveContent ? "Regenerate content" : "Generate content"} icon="sparkles-outline" busy={action.busy} onPress={generate} />
    </Card>
    {haveContent && <Card>
      <SectionTitle>Generated content</SectionTitle>
      <ContentFields key={`${draft.id}-${outputVersion}`} value={draft} change={change} />
      <View style={layout.wrap}>
        <Button label="Copy content" icon="copy-outline" variant="quiet" onPress={() => void action.run(async () => {
          const copied = await Clipboard.setStringAsync([draft.title, draft.description, draft.callToAction, draft.hashtags.join(" ")].join("\n\n"));
          if (!copied) throw new Error("The clipboard is unavailable. Select the text to copy it.");
          setMessage("Copied to clipboard.");
        })} disabled={action.busy} />
      </View>
      <Notice message={message} kind="success" />
      <Button label={draft.id ? "Save changes" : "Save as draft"} variant="secondary" disabled={action.busy} onPress={() => void action.run(async () => {
        checkContent(draft);
        await saveComposer();
        setMessage(draft.id ? "Changes saved." : "Draft saved.");
      })} />
      <Button label="Continue to image" icon="arrow-forward" disabled={action.busy} onPress={moveToImage} />
      <Body subtle>Review all details before you publish.</Body>
    </Card>}
    {canStartNew && <Button label="Start a new post" variant="quiet"
      onPress={() => setConfirm(true)} disabled={action.busy} />}
    <Confirm open={confirm} title="Start a new post?" detail="Save this post first if you want to keep your edits."
      action="Start new post" onCancel={() => setConfirm(false)} onConfirm={startNew} />
  </Screen>;
}
