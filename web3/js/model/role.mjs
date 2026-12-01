import { CN_base_model } from "./base_model.mjs"
import { CN_session } from "../session.mjs"

export class CN_model_role extends CN_base_model {
  constructor() {
    super({
      wording: {
        singular: "role",
        plural: "roles",
        posessive: "role's",
      },
      columns: {
        name: { title: "Name" },
        all_sites: { title: "All Sites", type: "boolean" },
        user_count: { title: "Users", type: "integer", table_prefix: false },
      },
      properties: {
        name: { title: "Name", is_constant: () => true },
        tier: { title: "Tier", type: "integer", is_constant: () => true },
        all_sites: { title: "Access to All Sites", type: "boolean", is_constant: () => true },
        special: { title: "Special Role", type: "boolean", is_constant: () => true },
        edit_address: {
          title: "Edit Address",
          type: "boolean",
          help: `
            Whether the role can edit the following address properties:
            <ul>
              <li>Address Line 1</li>
              <li>Address Line 2</li>
              <li>City</li>
              <li>Region</li>
              <li>Postcode</li>
              <li>Country</li>
            </ul>
          `,
        },
        edit_phone: {
          title: "Edit Phone Number ",
          type: "boolean",
          help: `
            Whether the role can edit the following phone number properties:
            <ul>
              <li>Type</li>
              <li>Number</li>
            </ul>
          `,
        },
      },
    });
  }

  /**
   * Extend parent method
   */
  get_base_path(type) {
    // never include application in the role's path
    const parent_model = this.get_parent_model();
    return parent_model && "application" == parent_model.get_name() ? "role" : super.get_base_path(type);
  }
}
