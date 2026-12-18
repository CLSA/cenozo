import { CN_base_element } from "./base_element.mjs"
import { CN_common } from "../common.mjs"

export class CN_element_label extends CN_base_element {
  #tooltip = null;

  constructor(parent_el, config = {}) {
    if (!CN_common.is_object(config)) {
      throw new Error("Non-object config argument passed to CN_element_label constructor");
    }

    // don't replace classes, append them instead
    config.class = ["col-form-label text-sm-end fw-bold", config.class].join(" ").trim();

    super(parent_el, {
      ...{
        // default config
        type: "label",
        for: null, // the ID the label refers to
        value: "Label",
        help: null, // If defined this text will appear in a popup bubble
      },
      ...config
    });
  }

  /**
   * Extend parent method
   */
  async on_dom_remove() {
    await super.on_dom_remove();

    if (this.#tooltip) {
      this.#tooltip.dispose();
      this.#tooltip = null;
    }
  }

  /**
   * Extend parent method
   */
  _create_element() {
    const el = super._create_element();
    el.innerHTML = this.get_config("value");

    const for_value = this.get_config("for");
    if (null != for_value) el.setAttribute("for", for_value);

    const help = this.get_config("help");
    if (help) {
      el.innerHTML = `
        <i
          class="bi bi-info-circle-fill"
          data-bs-toggle="tooltip"
          data-bs-html="true"
          data-bs-title="${help.replace(/"/g, "&quot;")}"
        ></i> ${el.innerHTML}
      `;
      this.#tooltip = new bootstrap.Tooltip(el.querySelector(".bi-info-circle-fill"));
    }

    return el;
  }
}
