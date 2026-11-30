import { CN_action_view } from "../action/view.mjs"
import { CN_api } from "../api.mjs"
import { CN_base_model } from "./base_model.mjs"
import { CN_common } from "../common.mjs"
import { CN_modal_message } from "../modal/message.mjs"
import { CN_session } from "../session.mjs"

export class CN_model_form extends CN_base_model {
  constructor() {
    super({
      wording: {
        singular: "form",
        plural: "forms",
        posessive: "form's",
      },
      columns: {
        form_type: {
          column: "form_type.title",
          title: "Form Type",
        },
        uid: {
          column: "participant.uid",
          title: "UID",
        },
        date: { title: "Date", type: "date" },
      },
      properties: {
        form_type: {
          title: "Form Type",
          meta: { table: "form_type", column: "title" },
        },
        uid: {
          title: "UID",
          meta: { table: "participant", column: "uid" },
        },
        date: { title: "Date", type: "date", get_max: () => CN_common.get_date() },
        name: { meta: { table: "form_type", column: "name" }, is_hidden: () => true },
        participant_id: { is_hidden: () => true },
      },
    });
  }

  /**
   * Extends the parent method
   */
  get_base_path(type) {
    // do not include consent/event/etc in the path when the root model is participant or alternate
    return super.get_base_path(type).replace(/^((participant|alternate)(\/view)?\/[0-9]+)\/.+\/form$/, "$1/form");
  }
}

export class CN_view_form extends CN_action_view {
  /**
   * Extends the parent method
   */
  async get_text(type) {
    if ("crumb" == type) {
      return this.get_property_value("form_type");
    }

    return await super.get_text(type);
  }

  /**
   * Extend parent method
   */
  _create_footer_element() {
    const footer_el = super._create_footer_element();
    const left_btn_group_el = footer_el.querySelector("div[name=left-btn-group]");
    const right_btn_group_el = footer_el.querySelector("div[name=right-btn-group]");

    // add the download action
    const download_btn_el = this.constructor.html(
      '<button name="download" type="button" class="btn btn-light btn-outline-primary">Download</button>'
    );
    download_btn_el.addEventListener("click", async () => {
      try {
        const response = await CN_api.file(
          `form/${this.get_model().get_identifier()}`,
          "application/pdf",
          {},
          true,
        );
        CN_common.download_file(
          await response.blob(),
          response.headers.get("content-disposition").match(/filename=(.*);/)[1],
        );
      } catch (error) {
        if (CN_common.is_uri_error(error, 404)) {
          CN_modal_message.create_and_open({
            header_class: "text-bg-danger",
            title: "File Not Found",
            message: "Sorry, the file you are trying to download doesn't exist on the server.",
          });
        } else {
          throw error;
        }
      }
    });
    left_btn_group_el.append(download_btn_el);

    // add a view-participant button when the parent model isn't the participant
    const parent_model = this.get_model().get_parent_model();
    if (null == parent_model || "participant" != parent_model.get_name()) {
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

    return footer_el;
  }
}
