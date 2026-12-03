import { module, test } from "qunit";
import { hfEmojiChar } from "../../discourse/lib/hf-emoji";

module("Häkelfans | Unit | hfEmojiChar", function () {
  test("zet een emoji-naam om naar het teken", function (assert) {
    assert.strictEqual(hfEmojiChar("smiley"), "😃");
    assert.strictEqual(
      hfEmojiChar("heart"),
      "\u2764\ufe0f",
      "met variatieteken, anders zwart tekstsymbool"
    );
  });

  test("ook met huidskleur", function (assert) {
    assert.strictEqual(hfEmojiChar("waving_hand:t2"), "👋🏻");
  });

  test("onbekende (eigen) emoji geeft null", function (assert) {
    assert.strictEqual(hfEmojiChar("hf_eigen_emoji"), null);
  });
});
