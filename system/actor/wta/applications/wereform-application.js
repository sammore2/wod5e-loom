import { generateLocalizedLabel } from '../../../api/generate-localization.js'
import { _updateToken } from '../scripts/forms.js'
import { applySystemPatch } from '../../scripts/counters.js'
const { BaseWindow, LoomHandlebarsMixin } = Loom

export class WereformApplication extends LoomHandlebarsMixin(BaseWindow) {
  constructor(options = {}) {
    const formKey = options.formKey || (typeof options.form === 'string' ? options.form : '')
    const { form: _ignoredForm, ...restOptions } = options
    super(restOptions)
    this.formContext = { actor: options.actor, form: formKey }
  }

  get title() {
    const label =
      generateLocalizedLabel(this.formContext.form, 'wereform') ||
      this.document?.derivedData?.forms?.[this.formContext.form]?.displayName ||
      this.formContext.form ||
      ''
    return `Wereform Editor - ${label}`
  }

  get document() {
    return Loom.actors.get(this.formContext.actor.id ?? this.formContext.actor._id)
  }

  static DEFAULT_OPTIONS = {
    id: 'wod5e-wereform-editor',
    tag: 'form',
    form: {
      submitOnChange: true,
      handler: WereformApplication.wereformHandler
    },
    window: {
      icon: 'fas fa-gear',
      title: 'WereForm Editor',
      resizable: true
    },
    classes: ['wod5e', 'sheet', 'werewolf', 'application', 'wereform'],
    position: {
      width: 480,
      height: 400
    },
    actions: {
      pickFile: async function (event, target) {
        event.preventDefault()
        const formKey = this.formContext.form
        if (!formKey || !this.document) return
        if (Loom.windowManager?.open && Loom.windows?.FilePickerWindow) {
          Loom.windowManager.open('file-picker', Loom.windows.FilePickerWindow, {
            onSelect: async (path) => {
              const systemData = applySystemPatch(this.document.systemData ?? this.document.system ?? {}, [
                [['forms', formKey, 'token', 'img'], path]
              ])
              await this.document.update({ [`system.forms.${formKey}.token.img`]: path, systemData })
              if (formKey === this.document.system?.activeForm) {
                await _updateToken(this.document, formKey)
              }
              this.render()
            }
          })
        }
      }
    }
  }

  static PARTS = {
    form: {
      template:
        'marketplace/rulesets/wod5e/display/wta/applications/wereform-application/wereform-application.hbs'
    },
    tabs: {
      template: 'marketplace/rulesets/wod5e/display/shared/items/parts/tab-navigation.hbs'
    },
    description: {
      template: 'marketplace/rulesets/wod5e/display/wta/applications/wereform-application/parts/description.hbs'
    },
    tokenSettings: {
      template:
        'marketplace/rulesets/wod5e/display/wta/applications/wereform-application/parts/token-settings.hbs'
    }
  }

  tabGroups = {
    primary: 'description'
  }

  tabs = {
    description: {
      id: 'description',
      group: 'primary',
      icon: '',
      label: 'WOD5E.Tabs.Description'
    },
    tokenSettings: {
      id: 'token-settings',
      group: 'primary',
      icon: '',
      label: 'WOD5E.Tabs.TokenSettings'
    }
  }

  #getTabs() {
    const tabs = this.tabs

    for (const tab of Object.values(tabs)) {
      tab.active = this.tabGroups[tab.group] === tab.id
      tab.cssClass = tab.active ? 'active' : ''
    }

    return tabs
  }

  async _prepareContext() {
    // Top-level variables
    const data = { ...this.formContext }
    const actorData = this?.document?.system

    // Prepare tabs
    data.tabs = this.#getTabs()

    // Define the data the template needs
    const derivedForm = this?.document?.derivedData?.forms?.[data.form] || {}
    const savedForm = actorData?.forms?.[data.form] || {}
    data.formData = { ...derivedForm, ...savedForm }

    return data
  }

  activateListeners(html) {
    // Activate listeners
    super.activateListeners(html)
  }

  async _preparePartContext(partId, context) {
    switch (partId) {
      // Description
      case 'description':
        // Tab data
        context.tab = context.tabs.description

        // Part-specific data
        context.formDescription = context.formData?.description || ''
        context.enrichedDescription =
          await Loom.applications.ux.TextEditor.implementation.enrichHTML(
            context.formData?.description || ''
          )

        break

      // Token settings
      case 'tokenSettings':
        // Tab data
        context.tab = context.tabs.tokenSettings

        // Part-specific data
        context.formTokenImg = context.formData?.token?.img || ''

        break
    }

    return context
  }

  static async wereformHandler(event, form, formData) {
    // Update the source document
    await this.document.update(formData.object)

    // Check if we need to update the token data
    if (this.formContext.form === this.document.system.activeForm) {
      await _updateToken(this.document, this.document.system.activeForm)
    }

    // Re-render the application
    this.render()
  }
}
