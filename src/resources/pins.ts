/**
 * Pins — closeup detail, related modules, comments.
 *
 * Grounded in captures (pin closeup browsing, 2026-08-30):
 *  - GET `PinResource/get/`          → v3_get_pin (full closeup pin).
 *    Options: `{id, field_set_key: "auth_web_main_pin", add_fields,
 *    noCache, fetch_visual_search_objects, get_page_metadata}`.
 *  - GET `RelatedModulesResource/get/` → v3_related_modules_for_pin.
 *    Options: `{pin_id, context_pin_ids, context_near_dup_image_sigs,
 *    page_size, source, top_level_source, ..., bookmarks}`. Data is an
 *    array of modules; pin modules ARE complete pin objects.
 *  - GET `UnifiedCommentsResource/get/` → v3_get_aggregated_pin_data_unified_comments.
 *    Options: `{aggregated_pin_id, page_size, is_reversed, ...}`. Data is
 *    an array of aggregated comments.
 *  - POST `AggregatedCommentResource/create/` — post a comment.
 *    Options: `{force, objectId (=aggregated_pin_id), pinId, tags, text}`.
 */

import type { PinterestPin, PinterestUser } from "../types.js";
import type { PinterestClient } from "../client.js";

/** Full pin from `PinResource/get` (v3_get_pin) — richer than feed pins. */
export interface PinDetail extends PinterestPin {
  repin_count?: number;
  share_count?: number;
  comment_count?: number;
  favorite_user_count?: number;
  is_video?: boolean;
  is_playable?: boolean;
  method?: string;
  media_attribution?: unknown;
  closeup_description?: string | null;
  alt_text?: string | null;
  story_pin_data?: unknown;
  aggregated_pin_data?: {
    id?: string;
    node_id?: string;
    comment_count?: number;
    aggregated_stats?: Record<string, unknown>;
    did_it_data?: Record<string, unknown>;
    is_shop_the_look?: boolean;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** One aggregated comment from `UnifiedCommentsResource/get`. */
export interface AggregatedComment {
  node_id: string;
  id: string;
  type: "aggregatedcomment";
  text: string;
  comment_count?: number;
  tagged_users?: unknown[];
  tags?: unknown[];
  is_edited?: boolean;
  reaction_by_me?: number;
  helpful_count?: number;
  created_at?: string;
  user?: Partial<PinterestUser>;
  highlighted_by_pin_owner?: boolean;
  reaction_counts?: Record<string, number>;
  marked_helpful_by_me?: boolean;
  [key: string]: unknown;
}

/** A module inside the related-modules feed. */
export interface RelatedModule {
  type?: "story" | "pin";
  story_type?: string;
  title?: { format?: string; args?: unknown[] };
  id?: string;
  node_id?: string;
  /** When type === "pin", the module IS a pin object. */
  images?: PinterestPin["images"];
  description?: string;
  grid_title?: string;
  pinner?: PinterestUser;
  objects?: unknown[];
  [key: string]: unknown;
}

export interface GetPinOptions {
  pinId: string;
  /** "auth_web_main_pin" (logged in) or "web_main_pin" (guest). */
  fieldSetKey?: string;
  addFields?: string;
  noCache?: boolean;
  fetchVisualSearchObjects?: boolean;
  getPageMetadata?: boolean;
}

export interface RelatedPinsOptions {
  pinId: string;
  contextPinIds?: string[];
  contextNearDupImageSigs?: string[];
  homefeedSourceSig?: boolean | null;
  pageSize?: number;
  searchQuery?: string;
  source?: "pin" | "feed_home" | string;
  topLevelSource?: string;
  topLevelSourceDepth?: number;
  isPdp?: boolean;
  additionalFields?: string[];
  clientTrackingParams?: string;
  bookmarks?: string[];
}

export interface GetCommentsOptions {
  /** The pin's `aggregated_pin_data.id` (== comment filter objectId). */
  aggregatedPinId: string;
  pageSize?: number;
  isReversed?: boolean;
  commentFeaturedIds?: string[];
}

export interface AddCommentOptions {
  pinId: string;
  /** The pin's `aggregated_pin_data.id`. */
  aggregatedPinId: string;
  text: string;
  tags?: string[];
  force?: boolean;
}

export class PinsResource {
  constructor(private readonly c: PinterestClient) {}

  /** Full closeup pin detail (`v3_get_pin`). */
  async get(options: GetPinOptions): Promise<PinDetail> {
    const env = await this.c.transport.resource<PinDetail>({
      name: "PinResource",
      action: "get",
      options: {
        id: options.pinId,
        field_set_key: options.fieldSetKey ?? "auth_web_main_pin",
        add_fields:
          options.addFields ??
          "pin.gen_ai_topics,pin.is_eligible_for_image_download,pin.is_eligible_for_ai_comparison,pin.has_hidden_inner_pin",
        noCache: options.noCache ?? true,
        fetch_visual_search_objects: options.fetchVisualSearchObjects ?? false,
        get_page_metadata: options.getPageMetadata ?? false,
      },
      sourceUrl: "/",
    });
    return env.resource_response.data;
  }

  /** "More to explore" feed under a pin (`v3_related_modules_for_pin`). */
  async related(
    options: RelatedPinsOptions,
  ): Promise<{ modules: RelatedModule[]; pins: PinDetail[] }> {
    const opts: Record<string, unknown> = {
      additional_fields: options.additionalFields ?? ["pin.gen_ai_topics"],
      pin_id: options.pinId,
      context_pin_ids: options.contextPinIds ?? [],
      context_near_dup_image_sigs: options.contextNearDupImageSigs ?? [],
      homefeed_source_sig: options.homefeedSourceSig ?? null,
      page_size: options.pageSize ?? 12,
      search_query: options.searchQuery ?? "",
      source: options.source ?? "pin",
      top_level_source: options.topLevelSource ?? "feed_home",
      top_level_source_depth: options.topLevelSourceDepth ?? 3,
      is_pdp: options.isPdp ?? false,
    };
    if (options.clientTrackingParams !== undefined) {
      opts.client_tracking_params = options.clientTrackingParams;
    }
    if (options.bookmarks !== undefined) opts.bookmarks = options.bookmarks;

    const env = await this.c.transport.resource<RelatedModule[]>({
      name: "RelatedModulesResource",
      action: "get",
      options: opts,
      sourceUrl: `/pin/${options.pinId}/`,
      forcePost: options.bookmarks !== undefined,
    });
    const modules = env.resource_response.data;
    return {
      modules,
      pins: modules.filter(
        (m): m is PinDetail & RelatedModule => m.type === "pin",
      ),
    };
  }

  /** Comments on a pin (`v3_get_aggregated_pin_data_unified_comments`). */
  async comments(
    options: GetCommentsOptions,
  ): Promise<{ comments: AggregatedComment[]; bookmark?: string | undefined }> {
    const env = await this.c.transport.resource<AggregatedComment[]>({
      name: "UnifiedCommentsResource",
      action: "get",
      options: {
        aggregated_pin_id: options.aggregatedPinId,
        comment_featured_ids: options.commentFeaturedIds ?? [],
        page_size: options.pageSize ?? 10,
        redux_normalize_feed: true,
        is_reversed: options.isReversed ?? false,
      },
      sourceUrl: "/",
    });
    return {
      comments: env.resource_response.data,
      bookmark: env.resource_response.bookmark,
    };
  }

  /** Post a comment (`AggregatedCommentResource/create`). */
  async addComment(options: AddCommentOptions): Promise<AggregatedComment> {
    const env = await this.c.transport.resource<AggregatedComment>({
      name: "AggregatedCommentResource",
      action: "create",
      options: {
        force: options.force ?? false,
        objectId: options.aggregatedPinId,
        pinId: options.pinId,
        tags: JSON.stringify(options.tags ?? []),
        text: options.text,
      },
      sourceUrl: `/pin/${options.pinId}/`,
      method: "POST",
    });
    return env.resource_response.data;
  }
}

export type {
  PinterestPin,
  PinterestUser,
};