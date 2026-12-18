import { CN_base_object } from "./base_object.mjs"
import { CN_session } from "./session.mjs"

/**
 * A object containing a number of helpful functions
 */
export class CN_base_app_session extends CN_base_object {
  #show_menu = true;

  /**
   * Determines whether to show the menu
   */
  show_menu() {
    return this.#show_menu;
  }

  constructor(show_menu = true) {
    super();

    if ("CN_base_app_session" == this.constructor) {
      throw new Error("Abstract class CN_base_app_session can't be instantiated.");
    }

    this.#show_menu = show_menu;
  }

  /**
   * Run after the session is rendered
   */
  async render() {
    if (this.#show_menu) {
      CN_session.update_breadcrumbs();
      CN_session.update_webphone();
    }
  }

  /**
   * Run after the session has started
   */
  async start() {
  }
}
