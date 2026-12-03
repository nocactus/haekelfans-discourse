import Component from "@glimmer/component";
import { tracked } from "@glimmer/tracking";
import { on } from "@ember/modifier";
import { action } from "@ember/object";
import { schedule } from "@ember/runloop";
import { service } from "@ember/service";
import { modifier } from "ember-modifier";
import EmojiPicker from "discourse/components/emoji-picker";
import icon from "discourse/helpers/d-icon";
import { ajax } from "discourse/lib/ajax";
import { i18n } from "discourse-i18n";
import { hfAvatarUrl } from "../../lib/hf-format";

export default class HfCommentBox extends Component {
  @service currentUser;

  @tracked value = "";
  @tracked busy = false;
  @tracked error = null;

  textarea = null;

  registerTextarea = modifier((element) => {
    this.textarea = element;
    return () => (this.textarea = null);
  });

  get avatarSrc() {
    return hfAvatarUrl(this.currentUser?.avatar_template, 30);
  }

  get placeholderText() {
    return i18n(themePrefix("hf.comment_placeholder"));
  }

  get sendTitle() {
    return i18n(themePrefix("hf.reply"));
  }

  @action
  updateValue(event) {
    this.value = event.target.value;
  }

  @action
  insertEmoji(code) {
    const el = this.textarea;
    const text = `:${code}:`;
    const start = el?.selectionStart ?? this.value.length;
    const end = el?.selectionEnd ?? this.value.length;
    const before = this.value.slice(0, start);
    const after = this.value.slice(end);
    // Spatie ervoor als de emoji direct achter een woord komt, anders
    // herkent Discourse ":code:" niet als emoji.
    const lead = before && !/\s$/.test(before) ? " " : "";
    const trail = after.startsWith(" ") ? "" : " ";
    this.value = `${before}${lead}${text}${trail}${after}`;
    const caret = before.length + lead.length + text.length + trail.length;
    schedule("afterRender", () => {
      if (this.textarea) {
        this.textarea.focus();
        this.textarea.setSelectionRange(caret, caret);
      }
    });
  }

  @action
  async submit(event) {
    event?.preventDefault();
    const raw = this.value.trim();
    if (!raw || this.busy) {
      return;
    }
    this.busy = true;
    this.error = null;
    try {
      const post = await ajax("/posts.json", {
        type: "POST",
        data: {
          topic_id: this.args.topicId,
          raw,
          reply_to_post_number: this.args.replyToPostNumber ?? undefined,
          hf_no_onebox: "true",
        },
      });
      this.value = "";
      this.args.onPosted?.(post);
    } catch (e) {
      this.error = i18n(themePrefix("hf.composer.error_generic"));
      throw e;
    } finally {
      this.busy = false;
    }
  }

  @action
  onKeydown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }
  }

  <template>
    <form class="hf-comment-box" {{on "submit" this.submit}}>
      {{#if this.currentUser}}
        <div class="hf-comment-box__avatar">
          <img src={{this.avatarSrc}} alt="" loading="lazy" />
        </div>
      {{/if}}
      <div class="hf-comment-box__field">
        <textarea
          rows="1"
          placeholder={{this.placeholderText}}
          value={{this.value}}
          disabled={{this.busy}}
          {{on "input" this.updateValue}}
          {{on "keydown" this.onKeydown}}
          {{this.registerTextarea}}
        ></textarea>
        <EmojiPicker
          @didSelectEmoji={{this.insertEmoji}}
          @btnClass="hf-comment-box__emoji btn-transparent"
          @context="topic"
          @disabled={{this.busy}}
        />
        <button
          type="submit"
          class="hf-comment-box__send"
          disabled={{this.busy}}
          title={{this.sendTitle}}
        >{{icon "paper-plane"}}</button>
      </div>
      {{#if this.error}}
        <p class="hf-comment-box__error">{{this.error}}</p>
      {{/if}}
    </form>
  </template>
}
