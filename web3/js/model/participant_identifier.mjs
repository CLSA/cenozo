import { CN_action_add } from "../action/add.mjs"
import { CN_action_list } from "../action/list.mjs"
import { CN_action_view } from "../action/view.mjs"
import { CN_base_model } from "./base_model.mjs"
import { CN_model_participant } from "./participant.mjs"
import { CN_session } from "../session.mjs"

export class CN_model_participant_identifier extends CN_base_model {
  constructor() {
    super({
      wording: {
        singular: "participant identifier",
        plural: "participant identifiers",
        posessive: "participant identifier's",
      },
      columns: {
        identifier: { column: "identifier.name", title: "Identifier" },
        uid: { column: "participant.uid", title: "UID" },
        value: { title: "Value" },
      },
      properties: {
        identifier_id: {
          column: "participant_identifier.identifier_id",
          title: "Identifier",
          type: "enum",
          enum: { path: "identifier" },
          is_constant: () => "view" == this.get_action_name(),
        },
        participant_id: {
          column: "participant_identifier.participant_id",
          title: "Participant",
          type: "typeahead",
          typeahead: CN_model_participant.get_typeahead(),
        },
        value: { title: "Value" },
        locked: { meta: { table: "identifier", column: "locked" }, is_hidden: () => true },
        identifier: { meta: { table: "identifier", column: "name" }, is_hidden: () => true },
      }
    });
  }

  /**
   * Extend parent method
   */
  allow_add() {
    let allow = super.allow_add();
    if (!allow) return false;

    if ("list" == this.get_action_name()) {
      const parent_model = this.get_parent_model();
      allow = "identifier" != parent_model.get_name() || !parent_model.get_action().get_property_value("locked");
    }

    return allow;
  }

  /**
   * Extend parent method
   */
  allow_delete() {
    let allow = super.allow_delete();
    if (!allow) return false;

    if ("list" == this.get_action_name()) {
      const parent_model = this.get_parent_model();
      allow = "identifier" == parent_model.get_name() && !parent_model.get_action().get_property_value("locked");
    } else if ("view" == this.get_action_name()) {
      allow = !this.get_action().get_property_value("locked");
    }

    return allow;
  }

  /**
   * Extend parent method
   */
  allow_edit() {
    return (
      super.allow_edit() &&
      "view" == this.get_action_name() &&
      !this.get_action().get_property_value("locked")
    );
  }
}

export class CN_add_participant_identifier extends CN_action_add {
  /**
   * Extend parent method
   */
  async get_text(type) {
    if ("header" == type) {
      return "Create Participant Identifier";
    }
    return await super.get_text(type);
  }
}

export class CN_list_participant_identifier extends CN_action_list {
  /**
   * Extend parent method
   */
  async get_text(type) {
    if ("header" == type) {
      return (
        "identifier" == this.get_model().get_parent_model().get_name() ?
        "Participant List" :
        "participant" == this.get_model().get_parent_model().get_name() ?
        "Identifier List" :
        await super.get_text("header")
      )
    }
    return await super.get_text(type);
  }
}

export class CN_view_participant_identifier extends CN_action_view {
  /**
   * Extends the parent method
   */
  async get_text(type) {
    if ("crumb" == type) {
      return this.get_property_value("identifier");
    }

    return await super.get_text(type);
  }

  /**
   * Extends the parent method
   */
  _create_footer_element() {
    const footer_el = super._create_footer_element();

    // add a view-participant button when the parent model isn't the participant
    const parent_model = this.get_model().get_parent_model();
    if ("participant" != parent_model.get_name()) {
      const right_btn_group_el = footer_el.querySelector("div[name=right-btn-group]");
      const view_participant_btn_el = this.constructor.html(
        '<button name="view-participant" type="button" class="btn btn-primary">View Participant</button>'
      );
      right_btn_group_el.append(view_participant_btn_el);
      view_participant_btn_el.addEventListener("click", () => {
        CN_session.navigate_to(
          `participant/view/${this.get_property_value_for_record("participant_id")}`,
          { tab: "participant_identifier" },
        );
      });
    }

    if ("identifier" != parent_model.get_name()) {
      const right_btn_group_el = footer_el.querySelector("div[name=right-btn-group]");
      const view_identifier_btn_el = this.constructor.html(
        '<button name="view-identifier" type="button" class="btn btn-primary">View Identifier</button>'
      );
      right_btn_group_el.append(view_identifier_btn_el);
      view_identifier_btn_el.addEventListener("click", () => {
        CN_session.navigate_to(`identifier/view/${this.get_property_value_for_record("identifier_id")}`);
      });
    }

    return footer_el;
  }
}
