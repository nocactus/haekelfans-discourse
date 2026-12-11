import { getOwner } from "@ember/owner";
import { click, currentURL, fillIn, triggerKeyEvent, visit } from "@ember/test-helpers";
import { test } from "qunit";
import { acceptance } from "discourse/tests/helpers/qunit-helpers";
import topicFixtures from "discourse/tests/fixtures/discovery-fixtures";
import topicViewFixtures from "discourse/tests/fixtures/topic";
import { i18n } from "discourse-i18n";

export function hfTopicListResponse() {
  const list = structuredClone(topicFixtures["/latest.json"]);
  const t = list.topic_list.topics[0];
  t.title = "Decke gehäkelt";
  t.excerpt = "Meine neue Decke ist fertig :ghost::wink:.";
  t.hf_first_post_id = 101;
  t.hf_images = [1, 2, 3, 4, 5, 6].map((n) => ({
    url: `/images/d${n}.jpg`,
    thumb_url: `/images/d${n}.jpg`,
    width: 1200,
    height: 800,
  }));
  t.tags = [{ id: 1, name: "amigurumi", slug: "amigurumi" }, "tipps"];
  t.hf_reply_total = 3;
  t.hf_likers = { names: ["Karin", "Brenda"], count: 5, current_user_liked: false };
  t.hf_replies = [
    {
      post_id: 11,
      post_number: 3,
      reply_to_post_number: 2,
      reply_to_name: "Ramona Klein",
      username: "marga",
      name: "Marga de Boer",
      avatar_template: "/letter_avatar_proxy/v4/letter/m/aaaaaa/{size}.png",
      images: [
        { url: "/images/r1.jpg", thumb_url: "/images/r1.jpg", width: 800, height: 1000 },
      ],
      excerpt:
        'Das wird schon toll! <img src="/images/emoji/twitter/heart_eyes.png" title=":heart_eyes:" class="emoji" alt=":heart_eyes:"> Die sind mega s&uuml;&szlig; &hellip;',
      created_at: "2026-08-01T10:00:00Z",
      like_count: 1,
      current_user_reacted: false,
    },
  ];
  return list;
}

export function hfLikersResponse() {
  const users = [
    { id: 901, username: "karin", name: "Karin" },
    { id: 902, username: "brenda", name: "" },
    { id: 903, username: "marga", name: "Marga de Boer" },
  ];
  return { post_action_users: users };
}

export function hfTreeResponse(topicId) {
  return {
    topic_id: topicId,
    total: 1,
    page: 0,
    per_page: 50,
    replies: [
      {
        post_id: 11,
        post_number: 3,
        reply_to_post_number: null,
        username: "marga",
        name: "Marga de Boer",
        avatar_template: "/letter_avatar_proxy/v4/letter/m/aaaaaa/{size}.png",
        cooked: "<p>Das wird schon toll!</p>",
        created_at: "2026-08-01T10:00:00Z",
        like_count: 1,
        current_user_reacted: false,
        children: [
          {
            post_id: 12,
            post_number: 4,
            reply_to_post_number: 3,
            username: "ramona",
            name: "Ramona Klein",
            avatar_template: "/letter_avatar_proxy/v4/letter/r/bbbbbb/{size}.png",
            cooked: "<p>Danke Marga!</p>",
            created_at: "2026-08-02T10:00:00Z",
            like_count: 0,
            current_user_reacted: false,
            children: [],
          },
        ],
      },
    ],
  };
}

let pretenderServer;
let pretenderHelper;

acceptance("Häkelfans | timeline", function (needs) {
  needs.user();
  needs.pretender((server, helper) => {
    pretenderServer = server;
    pretenderHelper = helper;
    server.get("/latest.json", () => helper.response(hfTopicListResponse()));
    server.get("/post_action_users.json", () => helper.response(hfLikersResponse()));
    server.get("/haekelfans/topic/:id/tree.json", (request) =>
      helper.response(hfTreeResponse(parseInt(request.params.id, 10)))
    );
    server.get("/haekelfans/online.json", () =>
      helper.response({
        count: 3,
        users: [
          { id: 1, username: "karin", name: "Karin", avatar_template: "/letter_avatar_proxy/v4/letter/k/aaaaaa/{size}.png" },
          { id: 2, username: "brenda", name: "Brenda", avatar_template: "/letter_avatar_proxy/v4/letter/b/bbbbbb/{size}.png" },
        ],
      })
    );
    server.get("/u/:username/summary.json", () =>
      helper.response({
        user_summary: {
          likes_given: 21,
          likes_received: 5,
          topic_count: 2,
          post_count: 0,
        },
      })
    );
    server.get("/u/:username/card.json", (request) =>
      helper.response({
        user: {
          id: 42,
          username: request.params.username,
          name: "Marga de Boer",
          avatar_template: "/letter_avatar_proxy/v4/letter/m/aaaaaa/{size}.png",
        },
      })
    );
    server.get("/t/:id.json", (request) =>
      helper.response({
        id: parseInt(request.params.id, 10),
        title: "Decke gehäkelt",
        post_stream: {
          posts: [
            {
              id: 101,
              post_number: 1,
              cooked: "<p>Endlich ist meine Decke fertig.</p>",
            },
          ],
        },
      })
    );
  });

  test("toont tijdlijnkaarten in plaats van de topiclijst", async function (assert) {
    await visit("/latest");
    assert.dom(".hf-post-card").exists("tijdlijnkaart wordt gerenderd");
    assert.dom(".topic-list").doesNotExist("standaard topiclijst is vervangen");
    assert
      .dom(".hf-post-card .hf-post-card__title")
      .hasText("Decke gehäkelt", "titel op de kaart");
  });

  test("kaart toont likers, replies en reactieveld", async function (assert) {
    await visit("/latest");
    const card = ".hf-post-card:nth-of-type(1)";
    assert.dom(`${card} .hf-social__likers`).includesText("Karin");
    assert.dom(`${card} .hf-comment`).exists({ count: 1 });
    assert
      .dom(`${card} .hf-comment__replyto`)
      .includesText("Ramona Klein", "toont op wie gereageerd wordt");
    await click(`${card} .hf-comment__answer`);
    assert
      .dom(`${card} .hf-comment .hf-comment-box`)
      .exists("antwoordveld direct onder de reactie");
    assert
      .dom(`${card} .hf-comment__photos .hf-gallery__cell img`)
      .exists("foto van de reactie zichtbaar");
    assert
      .dom(`${card} .hf-comment__text img.emoji`)
      .exists("emoji in reply-excerpt als afbeelding gerenderd");
    assert
      .dom(`${card} .hf-comment__text`)
      .includesText("mega süß …", "HTML-entities in excerpt gedecodeerd");
    assert
      .dom(`${card} .hf-post-card__text img.emoji`)
      .exists({ count: 2 }, "emoji-shortcodes in topic-excerpt als afbeelding");
    assert
      .dom(`${card} .hf-post-card__text`)
      .doesNotIncludeText(":ghost:", "geen ruwe shortcode zichtbaar");
    assert.dom(`${card} .hf-comment-box textarea`).exists();
    assert
      .dom(`${card} .hf-comment-box__emoji svg.d-icon`)
      .exists("emoji-knop in het reactieveld");
    assert.dom(`${card} .hf-view-all`).includesText("3");
    assert.dom(`${card} .hf-post-card__gallery img`).exists();
    assert
      .dom(`${card} .hf-post-card__tags .hf-tag:nth-child(1)`)
      .hasText("amigurumi", "tag-object toont naam i.p.v. [object Object]");
    assert.dom(`${card} .hf-post-card__tags .hf-tag:nth-child(2)`).hasText("tipps");
    assert
      .dom(`${card} .hf-actions__like svg.d-icon`)
      .exists("like-knop gebruikt SVG-icoon");
    assert.dom(".hf-composer__cam svg.d-icon").exists("camera als SVG-icoon");
    assert
      .dom(document.body)
      .hasClass("hf-timeline-active", "body-class verbergt core-navigatie (CSS)");
  });

  test("masonry-galerij met +N-overlay en lightbox", async function (assert) {
    await visit("/latest");
    const gallery = ".hf-post-card:nth-of-type(1) .hf-post-card__gallery .hf-gallery";
    assert.dom(`${gallery} .hf-gallery__cell`).exists({ count: 5 }, "max 5 tegels");
    assert.dom(`${gallery} .hf-gallery__more`).hasText("+1", "overlay toont rest");
    await click(`${gallery} .hf-gallery__cell:nth-child(1)`);
    assert.dom(".hf-lightbox", document.body).exists("lightbox opent");
    assert.dom(".hf-lightbox__count", document.body).includesText("1 / 6");
    await triggerKeyEvent(document.body, "keydown", "ArrowRight");
    assert.dom(".hf-lightbox__count", document.body).includesText("2 / 6", "pijl navigeert");
    await triggerKeyEvent(document.body, "keydown", "Escape");
    assert.dom(".hf-lightbox", document.body).doesNotExist("Esc sluit");
  });

  test("topic-deeplink rendert kaartweergave", async function (assert) {
    await visit("/t/internationalization-localization/280");
    assert.dom(".hf-topic-view").exists("kaartweergave op topic-route");
    assert.dom(".hf-topic-view .hf-post-view").exists("post-view geladen");
    assert
      .dom(".hf-topic-view__back")
      .exists("terugknop naar de tijdlijn aanwezig");
    assert
      .dom(".hf-topic-view .hf-social__likers")
      .includesText(
        // Tekst uit het vertaalbestand: CI draait in het Engels, de site in het Duits.
        i18n(themePrefix("hf.likers_summary"), { names: "Karin, brenda", count: 1 }),
        "likers via post_action_users"
      );
    assert
      .dom(".hf-topic-view .hf-social__count")
      .exists("aantal reacties naast de likers");
    assert
      .dom(".hf-topic-view .hf-actions__like")
      .exists("knop Gefällt mir op de topic-pagina");
    await click(".hf-topic-view .hf-actions__reply");
    assert
      .dom(".hf-topic-view .hf-post-view > .hf-comment-box textarea")
      .isFocused("Reaktion zet de cursor in het reactieveld");
  });

  test("header toont instelbare nav-links", async function (assert) {
    await visit("/latest");
    assert.dom(".hf-nav-links a").exists({ count: 4 }, "vier links uit de setting");
    assert.dom(".hf-nav-links a").hasText("Häkelanleitungen");
    assert.dom(".hf-footer").exists("footer met instelbare kolommen");
    assert.dom(".hf-footer__col a").exists("footer-links gerenderd");
  });

  test("rechterkolom toont profielkaart en online-widget", async function (assert) {
    await visit("/latest");
    assert.dom(".hf-timeline__aside .hf-profile-card").exists();
    assert.dom(".hf-timeline__aside .hf-online-widget").includesText("3");
  });

  test("inline composer plaatst met auto-titel en no-onebox vlag", async function (assert) {
    let captured = null;
    pretenderServer.post("/posts.json", (request) => {
      captured = new URLSearchParams(request.requestBody);
      return pretenderHelper.response({
        id: 999,
        post_number: 1,
        topic_id: 4242,
        cooked: "<p>ok</p>",
      });
    });
    pretenderServer.get("/drafts/new_topic.json", () =>
      pretenderHelper.response({ draft: null, draft_sequence: 0 })
    );

    await visit("/latest");
    assert.dom(".hf-composer__collapsed").exists("rust-stand zichtbaar");
    await click(".hf-composer__opener");
    assert.dom(".hf-composer__form").exists("composer klapt open");
    await fillIn(
      ".hf-composer__raw",
      "Schau mal dieses tolle Garn aus dem Urlaub mit"
    );
    await click(".hf-composer__publish");
    assert.strictEqual(
      captured?.get("title"),
      "Schau mal dieses tolle Garn aus dem Urlaub",
      "titel automatisch uit eerste 8 woorden"
    );
    assert.strictEqual(
      captured?.get("hf_no_onebox"),
      "true",
      "link-preview staat standaard uit"
    );
    assert.dom(".hf-composer__collapsed").exists("composer klapt weer dicht");
  });

  test("reactieveld legt uit waarom verzenden mislukt", async function (assert) {
    let posted = 0;
    pretenderServer.post("/posts.json", () => {
      posted++;
      return pretenderHelper.response(422, {
        errors: ["Serverfout voor de test"],
      });
    });

    await visit("/latest");
    const box = ".hf-post-card:nth-of-type(1) .hf-comment-box";
    const min = getOwner(this).lookup("service:site-settings").min_post_length;

    await fillIn(`${box} textarea`, "x".repeat(min - 1));
    await click(`${box} .hf-comment-box__send`);
    assert.strictEqual(posted, 0, "te korte tekst gaat niet naar de server");
    assert
      .dom(`${box} .hf-comment-box__error`)
      .hasText(i18n(themePrefix("hf.comment_too_short"), { count: min }));

    await fillIn(`${box} textarea`, "x".repeat(min + 5));
    assert
      .dom(`${box} .hf-comment-box__error`)
      .doesNotExist("melding verdwijnt bij typen");

    await click(`${box} .hf-comment-box__send`);
    assert.strictEqual(posted, 1);
    assert
      .dom(`${box} .hf-comment-box__error`)
      .hasText("Serverfout voor de test", "servermelding wordt getoond");
  });

  test("bel opent meldingenmenu, avatar het profielmenu", async function (assert) {
    await visit("/latest");
    await click(".hf-bell button");
    assert.dom(".user-menu").exists("menu opent zonder paginawissel");
    assert
      .dom(document.documentElement)
      .hasClass("hf-menu-notifications", "meldingenmodus");
    await click(".header-dropdown-toggle.current-user button");
    assert.dom(".user-menu").exists("menu blijft open bij wissel naar profiel");
    assert
      .dom(document.documentElement)
      .hasClass("hf-menu-profile", "profielmodus");
    await click(".header-dropdown-toggle.current-user button");
    assert.dom(".user-menu").doesNotExist("tweede klik sluit het menu");
  });

  test("modal blokkeert scrollen en heeft optiemenu", async function (assert) {
    await visit("/latest");
    await click(".hf-post-card:nth-of-type(1) .hf-view-all");
    assert
      .dom(document.documentElement)
      .hasClass("hf-modal-open", "achtergrond geblokkeerd");
    await click(".hf-post-modal .hf-post-view__menu .hf-post-menu__toggle");
    assert
      .dom(".hf-post-modal .hf-post-view__menu .hf-post-menu__list button")
      .exists({ count: 5 }, "staf op andermans bericht: alle 5 opties incl. Melden");
    assert
      .dom(".hf-post-modal .hf-comment .hf-post-menu")
      .exists("menu ook bij reacties");
    await click(".hf-post-modal__close");
    assert
      .dom(document.documentElement)
      .doesNotHaveClass("hf-modal-open", "scroll weer vrij na sluiten");
  });

  test("tekst van kaart met galerij verbergt dubbele foto's", async function (assert) {
    await visit("/latest");
    assert
      .dom(".hf-post-card:nth-of-type(1) .hf-post-card__text")
      .hasClass("has-gallery", "foto's staan al in de galerij");
  });

  test("avatar en naam linken naar het profiel van de schrijver", async function (assert) {
    await visit("/latest");
    const card = ".hf-post-card:nth-of-type(1)";
    const poster = document
      .querySelector(`${card} .hf-post-card__name`)
      ?.getAttribute("data-user-card");
    assert.ok(poster, "naam van de schrijver heeft data-user-card");
    assert.dom(`${card} .hf-post-card__name`).hasAttribute("href", `/u/${poster}`);
    assert
      .dom(`${card} .hf-post-card__avatar a`)
      .hasAttribute("data-user-card", poster, "avatar opent dezelfde kaart");
    assert
      .dom(`${card} .hf-comment__name`)
      .hasAttribute("href", "/u/marga", "naam onder een reactie linkt ook");
    assert.dom(`${card} .hf-comment__avatar a`).hasAttribute("data-user-card", "marga");
  });

  test("klik op naam onder een reactie opent de gebruikerskaart", async function (assert) {
    await visit("/latest");
    await click(".hf-post-card:nth-of-type(1) .hf-comment__name");
    assert
      .dom(".user-card")
      .includesText("Marga de Boer", "gebruikerskaart van Discourse geopend");
    // /latest stuurt het theme altijd door naar de chronologische tijdlijn.
    assert.strictEqual(currentURL(), "/latest?order=created", "tijdlijn blijft staan");
  });

  test("tijdlijnkaart heeft zelf een optiemenu", async function (assert) {
    await visit("/latest");
    await click(".hf-post-card:nth-of-type(1) .hf-post-card__menu .hf-post-menu__toggle");
    assert
      .dom(".hf-post-card:nth-of-type(1) .hf-post-card__menu .hf-post-menu__list button")
      .exists({ count: 5 }, "bewerken, link, bladwijzer, melden, verwijderen");
  });

  test("verwijderen van de eerste post verwijdert het topic", async function (assert) {
    // Discourse staat het verwijderen van de eerste post nooit toe (403); dat gaat via het topic.
    const verzoeken = [];
    pretenderServer.delete("/t/:id", (request) => {
      verzoeken.push(request.url);
      return pretenderHelper.response({});
    });
    pretenderServer.delete("/posts/:id", (request) => {
      verzoeken.push(request.url);
      return pretenderHelper.response({});
    });
    const topicId = hfTopicListResponse().topic_list.topics[0].id;
    await visit("/latest");
    await click(".hf-post-card:nth-of-type(1) .hf-post-card__menu .hf-post-menu__toggle");
    await click(".hf-post-card:nth-of-type(1) .hf-post-card__menu .hf-post-menu__list .is-danger");
    await click(".dialog-footer .btn-primary");
    assert.deepEqual(verzoeken, [`/t/${topicId}`], "DELETE op het topic, niet op de post");
  });

  test("berichtmodal toont direct alle reacties, ook geneste", async function (assert) {
    await visit("/latest");
    await click(".hf-post-card:nth-of-type(1) .hf-view-all");
    assert.dom(".hf-post-modal").exists("modal opent");
    assert
      .dom(".hf-post-modal .hf-actions__like")
      .exists("knop Gefällt mir ook in de modal");
    assert
      .dom(".hf-post-modal .hf-comment")
      .exists({ count: 2 }, "niveau 1 en 2 direct zichtbaar");
    assert
      .dom(".hf-post-modal .hf-tree-node__more")
      .doesNotExist("niets ingeklapt");
    await click(".hf-post-modal__close");
    assert.dom(".hf-post-modal").doesNotExist("modal sluit");
  });
});

acceptance("Häkelfans | categorieënpagina", function (needs) {
  needs.user();

  test("/categories toont de standaard categorielijst", async function (assert) {
    await visit("/categories");
    assert.dom(".hf-timeline").doesNotExist("geen tijdlijn zonder topiclijst");
    assert
      .dom(".category-list, .category-boxes, .categories-and-latest, .category-list-item, .category-box")
      .exists("categorieën worden getoond");
  });
});

acceptance("Häkelfans | categorie-tijdlijn", function (needs) {
  needs.user();
  needs.pretender((server, helper) => {
    server.get("/haekelfans/online.json", () =>
      helper.response({ count: 0, users: [] })
    );
    server.get("/u/:username/summary.json", () =>
      helper.response({ user_summary: { likes_given: 0, likes_received: 0, topic_count: 0, post_count: 0 } })
    );
    server.get("/c/bug/1/l/latest.json", () => {
      const list = hfTopicListResponse();
      const about = structuredClone(list.topic_list.topics[0]);
      about.id = 11;
      about.title = "About the bug category";
      list.topic_list.topics.unshift(about);
      return helper.response(list);
    });
  });

  test("toont beschrijving bovenaan, zonder over-topic", async function (assert) {
    const site = getOwner(this).lookup("service:site");
    site.categories.find((c) => c.id === 1).topic_id = 11;
    await visit("/c/bug/1");
    assert.dom(".hf-category-intro").exists("beschrijvingskaart");
    assert.dom(".hf-category-intro__name").hasText("bug");
    assert
      .dom(".hf-post-card__title")
      .doesNotIncludeText("About the bug category", "over-topic verborgen");
  });
});

// Gedeeld concept (bijvoorbeeld van de Social Bot) op de topicpagina.
function hfSharedDraftTopic({ nested }) {
  const t = structuredClone(topicViewFixtures["/t/280/1.json"]);
  t.is_shared_draft = true;
  t.destination_category_id = 2;
  t.is_nested_view = nested;
  return t;
}

acceptance("Häkelfans | gedeeld concept, geneste weergave", function (needs) {
  needs.user({ admin: true, staff: true });
  needs.site({ shared_drafts_category_id: 9 });
  needs.pretender((server, helper) => {
    server.get("/t/280.json", () => helper.response(hfSharedDraftTopic({ nested: true })));
    server.get("/t/280/1.json", () => helper.response(hfSharedDraftTopic({ nested: true })));
    server.get("/n/:slug/:id.json", () => {
      const t = hfSharedDraftTopic({ nested: true });
      return helper.response({
        topic: t,
        op_post: t.post_stream.posts[0],
        roots: [],
        page: 0,
        has_more_roots: false,
      });
    });
    server.get("/post_action_users.json", () => helper.response(hfLikersResponse()));
    server.get("/haekelfans/topic/:id/tree.json", (request) =>
      helper.response(hfTreeResponse(parseInt(request.params.id, 10)))
    );
  });

  test("toont de publiceerknop", async function (assert) {
    await visit("/t/internationalization-localization/280");
    assert.dom(".nested-view").exists("geneste weergave actief");
    assert.dom(".hf-topic-view .hf-card").isVisible("eigen kaartweergave zichtbaar");
    // De theme-CSS wordt in de testomgeving niet geladen (alleen het
    // kleurenschema), dus "onzichtbaar" valt hier niet te testen. Wel de
    // structuur waar de verberg-regel in topic.scss van afhangt:
    // body.archetype-regular .nested-view > :not(.hf-topic-view)…
    assert.dom(document.body).hasClass("archetype-regular", "body-class voor topic.scss");
    assert
      .dom(".nested-view > .hf-topic-view")
      .exists("eigen kaart is direct kind van .nested-view, dus blijft zichtbaar");
    assert
      .dom(".nested-view > .nested-view__op")
      .exists("bericht van Discourse is direct kind, dus verborgen door topic.scss");
    assert
      .dom(".nested-view > .nested-view__header")
      .exists("titel van Discourse is direct kind, dus verborgen door topic.scss");
    assert
      .dom(".shared-draft-controls .publish-shared-draft")
      .exists({ count: 1 }, "één publiceerknop");
  });
});

acceptance("Häkelfans | gedeeld concept, platte weergave", function (needs) {
  needs.user({ admin: true, staff: true });
  needs.site({ shared_drafts_category_id: 9 });
  needs.pretender((server, helper) => {
    server.get("/t/280.json", () => helper.response(hfSharedDraftTopic({ nested: false })));
    server.get("/t/280/1.json", () => helper.response(hfSharedDraftTopic({ nested: false })));
    server.get("/post_action_users.json", () => helper.response(hfLikersResponse()));
    server.get("/haekelfans/topic/:id/tree.json", (request) =>
      helper.response(hfTreeResponse(parseInt(request.params.id, 10)))
    );
  });

  test("toont de publiceerknop van Discourse maar één keer", async function (assert) {
    await visit("/t/internationalization-localization/280");
    assert
      .dom(".shared-draft-controls .publish-shared-draft")
      .exists({ count: 1 }, "geen dubbele balk naast die van Discourse");
  });
});

acceptance("Häkelfans | Security/Interface-tabblad, beheerder", function (needs) {
  needs.user({ admin: true, moderator: true, staff: true });

  test("beheerder krijgt de class hf-admin", async function (assert) {
    await visit("/categories");
    assert
      .dom(document.documentElement)
      .hasClass("hf-admin", "Security en Interface blijven zichtbaar voor beheerders");
  });
});

acceptance("Häkelfans | Security/Interface-tabblad, lid", function (needs) {
  needs.user({ admin: false, moderator: false, staff: false });

  test("lid krijgt de class hf-admin niet", async function (assert) {
    await visit("/categories");
    assert
      .dom(document.documentElement)
      .doesNotHaveClass("hf-admin", "Security en Interface blijven verborgen voor leden");
  });
});
