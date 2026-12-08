import { CORE_TOPIC_GUIDES, type TopicGuide } from "./study-guides-core";
import { DEV_TOPIC_GUIDES } from "./study-guides-dev";
import { LLD_TOPIC_GUIDES } from "./study-guides-lld";

export type { TopicGuide };

const ALL_GUIDES: Record<string, TopicGuide> = {
  ...CORE_TOPIC_GUIDES,
  ...DEV_TOPIC_GUIDES,
  ...LLD_TOPIC_GUIDES,
};

export function getTopicGuide(subjectSlug: string, orderIndex: number): TopicGuide | null {
  return ALL_GUIDES[`${subjectSlug}:${orderIndex}`] ?? null;
}
