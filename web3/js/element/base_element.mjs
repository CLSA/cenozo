import { CN_base_object } from "../base_object.mjs"
import { CN_common } from "../common.mjs"
import { CN_i18n } from "../i18n.mjs"

/**
 * Base class for all elements
 * @event domadd: ran when the element is added to the DOM
 * @event domremove: ran when the element is removed from the DOM
 */
export class CN_base_element extends CN_base_object {
  // The DOMParser used by create() when creating elements from HTML strings
  static #dom_parser = new DOMParser();

  #element;
  #parent_el;
  #i18n;
  #event_listeners = {};

  /**
   * Constructor
   * @param Element parent_el: The element's parent element
   * @param object config: A set of key/value pairs containing all of the modal's configuration parameters
   */
  constructor(parent_el, config = {}) {
    if (!CN_common.is_object(config)) {
      throw new Error("Non-object config argument passed to CN_base_element constructor");
    }

    super({
      ...{
        // default config
        type: "div", // the root element type
        id: null, // will be added to the element as an attribute if defined
        name: null, // will be added to the element as an attribute if defined
        class: null, // will be added to the element as an attribute if defined
        style: null, // will be added to the element as an attribute if defined
        i18n_data: null, // i18n data object can be passed if needed (see t() method)
      },
      ...config
    });

    if ("CN_base_element" == this.constructor) {
      throw new Error("Abstract class CN_base_element can't be instantiated.");
    }

    // store all properties in the config parameter
    this.set_parent_element(parent_el);
  }

  /**
   * ADD DOCS
   */
  t(path, params = {}, lang = null) {
    // create i18n object on demand
    if (!this.#i18n) {
      this.#i18n = new CN_i18n();
      const i18n_data = this.get_config("i18n_data");
      if (i18n_data) this.#i18n.set_data(i18n_data);
    }
    return this.#i18n.get(path, params, lang);
  }

  /**
   * ADD DOCS
   */
  add_event_listener(type, callback, once = false) {
    if (!CN_common.is_array(this.#event_listeners[type])) this.#event_listeners[type] = [];
    this.#event_listeners[type].push({ callback: callback, once: once });
  }

  /**
   * ADD DOCS
   */
  run_event_listeners(type, ...args) {
    if (CN_common.is_array(this.#event_listeners[type])) {
      this.#event_listeners[type] = this.#event_listeners[type].filter((listener, index, arr) => {
        listener.callback(...args);
        return !listener.once; // remove any listeners that are only called once
      });
    }
  }

  /**
   * ADD DOCS
   */
  get_element() {
    if (undefined === this.#element) {
      this.#element = this._create_element();
      this.update_element();
    }
    return this.#element;
  }

  /**
   * ADD DOCS
   */
  get_parent_element() {
    return this.#parent_el;
  }

  /**
   * Sets the element's parent (needed to fire DOM add/remove events)
   */
  set_parent_element(parent_el) {
    if (null != parent_el && !CN_common.is_element(parent_el)) {
      throw new Error("Setting parent element to non-element");
    }

    this.#parent_el = parent_el;

    if (null != this.#parent_el) {
      const observer = new MutationObserver(async mutation => {
        if (this.#element) {
          if (this.#parent_el.contains(this.#element)) {
            await this.on_dom_add();
          } else {
            observer.disconnect();
            await this.on_dom_remove();
          }
        }
      });
      observer.observe(this.#parent_el, { childList: true });
    }
  }

  /**
   * ADD DOCS
   */
  _create_element() {
    const type = this.get_config("type");
    const el = this.constructor.html(`<${type}></${type}>`);

    const id = this.get_config("id");
    if (null != id) el.setAttribute("id", id);
    const name = this.get_config("name");
    if (null != name) el.setAttribute("name", name);
    const class_list = this.get_config("class");
    if (null != class_list) el.classList = class_list;
    let style = this.get_config("style");
    if (CN_common.is_string(style)) style = JSON.decode(style);
    if (CN_common.is_object(style)) {
      for (const prop in style) {
        el.style[prop] = style[prop];
      }
    }

    return el;
  }

  /**
   * ADD DOCS
   */
  update_element() {}

  /**
   * ADD DOCS
   */
  async on_dom_add() {
    this.run_event_listeners("domadd");
  }

  /**
   * ADD DOCS
   */
  async on_dom_remove() {
    this.run_event_listeners("domremove");
  }

  /**
   * ADD DOCS
   */
  static set_disabled(element, disabled) {
    if (!CN_common.is_element(element)) {
      if (element) console.error(`Tried to set disabled state on non element.`);
    } else {
      if (disabled) {
        element.setAttribute("disabled", true);
        element.classList.add("disabled");
      } else {
        element.removeAttribute("disabled");
        element.classList.remove("disabled");
      }
    }
  }
  static disable(element) { this.set_disabled(element, true); }
  static enable(element) { this.set_disabled(element, false); }

  /**
   * ADD DOCS
   */
  static set_hidden(element, hidden) {
    if (!CN_common.is_element(element)) {
      if (element) console.error(`Tried to set hidden state on non element.`);
    } else {
      if (hidden) {
        element.classList.add("d-none");
        element.classList.add("d-sm-none");
      } else {
        element.classList.remove("d-none");
        element.classList.remove("d-sm-none");
      }
    }
  }
  static hide(element) { this.set_hidden(element, true); }
  static show(element) { this.set_hidden(element, false); }

  /**
   * Creates a "please wait" blocking modal
   * @param async function or promise or [promise]: fn The function, promise or array of promises to wait for
   * @return Promise
   */
  static async wait_for(fn, delay = 500) {
    const modal_el = this.html(`
      <div class="modal fade" tabindex="-1">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header text-bg-primary">
              <h1 class="modal-title fw-bold fs-5">Please Wait...</h1>
            </div>
            <div class="modal-body text-center">
              <img src="${CENOZO_URL}/img/loading.gif"></img>
            </div>
          </div>
        </div>
      </div>
    `);
    document.querySelector("body").append(modal_el);
    const modal_bs = new bootstrap.Modal(modal_el, { keyboard: false, backdrop: "static" });

    // wait for delay before showing the modal
    let timeout_id = setTimeout(() => {
      modal_bs.show();
      timeout_id = null;
    }, delay);

    try {
      // if fn is a function the await it, otherwise await fn as a promise
      if (CN_common.is_function(fn)) {
        await fn();
      } else if (CN_common.is_array(fn)) {
        await Promise.all(fn);
      } else {
        await fn;
      }
    } finally {
      if (null != timeout_id) {
        // if the timeout exists then the modal hasn't been shown, so just cancel it
        clearTimeout(timeout_id);
      } else {
        // if the timeout no longer exists then the modal is showing, so dispose and remove it
        try {
          modal_bs.dispose();
          modal_el.remove();
        } catch (error) {
          // ignore errors, it means the modal has already been removed
        }
      }
    }
  }

  /**
   * Converts an HTML string into an Element object
   * @param string input: HTML expressed as a string
   * @return Element
   */
  static html(input) {
    if (undefined === input) throw new Error("element.create: must provide 1 argument, 0 provided");

    let html = input.trim();
    if (0 == html.length) throw new Error("element.create: argument cannot be empty");

    // some elements can't be created with the dom parser, so create it using createElement() instead
    if (html.match(/^<t[drbhf]/)) {
      const template = document.createElement("template");
      template.innerHTML = html;
      return template.content.firstElementChild;
    }

    return CN_base_element.#dom_parser.parseFromString(html, "text/html").body.firstChild;
  }

  /**
   * ADD DOCS
   */
  static create(config = {}) {
    return (new this(null, config)).get_element();
  }

  /**
   * ADD DOCS
   */
  static append(parent_el, config = {}) {
    const obj = new this(parent_el, config)
    if (parent_el) parent_el.append(obj.get_element());
    return obj;
  }

  /**
   * ADD DOCS
   */
  static prepend(parent_el, config = {}) {
    const obj = new this(parent_el, config)
    if (parent_el) parent_el.prepend(obj.get_element());
    return obj;
  }

  /**
   * ADD DOCS
   */
  static replace(parent_el, config = {}) {
    const obj = new this(parent_el, config);
    if (parent_el) parent_el.replaceChildren(obj.get_element());
    return obj;
  }
}
