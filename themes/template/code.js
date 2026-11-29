/**
 * Guinevere Theme Template
 *
 * Demonstrates the core Guinevere session helpers:
 * - theme.element(), theme.on(), theme.onST(), theme.setStyle()
 * - theme.settings.get() / theme.settings.set() for persistent options
 * - theme.appearance.override() for palette tokens
 * - theme.createPanelWorkspace() for hosting SillyTavern's native settings panels
 *
 * All changes registered through `theme` are automatically cleaned up when the
 * user switches or disables the theme, so no custom disable() function is needed.
 */
export async function execute(theme) {
	// Resolve DOM nodes inside execute(): JS modules are cached across theme switches.
	const root = theme.element("#template-shell");
	const find = (selector) => root.querySelector(selector);

	const modal = find("#template-settings-modal");
	const tabs = find("#template-settings-tabs");
	const panelsTarget = find("#template-settings-panels");
	const accentToggle = find("#template-accent-toggle");

	// 1. Load persistent theme options (saved per theme ID in extension_settings).
	const options = theme.settings.get({ customAccent: false });

	function applyAppearance() {
		theme.appearance.override({
			accent: options.customAccent ? "#7aa2f7" : null,
		});
		accentToggle.checked = options.customAccent;
	}

	// 2. Host SillyTavern's native settings panels in our modal.
	const workspace = theme.createPanelWorkspace({
		target: panelsTarget,
		onSelect(entry) {
			find("#template-settings-title").textContent = entry.button.textContent;
		},
	});

	for (const { element, label } of theme.st.listPanels()) {
		const button = document.createElement("button");
		button.type = "button";
		button.textContent = label;
		theme.ownElement(button);
		tabs.append(button);
		workspace.add({ panel: element, button });
	}
	workspace.selectFirst();

	// 3. Sync header with live SillyTavern persona & conversation state.
	function updateHeader() {
		const persona = theme.st.getPersona();
		const conversation = theme.st.getConversation();
		const hasChat = theme.st.getContext().chatId != null;

		find("#template-chat-name").textContent = hasChat
			? conversation.name
			: "Welcome";
		find("#template-persona-name").textContent = persona.name;
		find("#template-persona-avatar").src = persona.avatarUrl;
	}

	// 4. Wire up UI & SillyTavern events with automatic cleanup.
	theme.on(find("#template-settings-open"), "click", () => {
		modal.hidden = false;
	});
	theme.on(find("#template-settings-close"), "click", () => {
		modal.hidden = true;
	});
	theme.on(modal, "click", (event) => {
		if (event.target === modal) modal.hidden = true;
	});
	theme.on(document, "keydown", (event) => {
		if (event.key === "Escape" && !modal.hidden) modal.hidden = true;
	});
	theme.on(accentToggle, "change", (event) => {
		options.customAccent = event.target.checked;
		theme.settings.set({ customAccent: options.customAccent });
		applyAppearance();
	});

	for (const eventName of [
		"settingsUpdated",
		"personaChanged",
		"personaUpdated",
		"chatChanged",
	]) {
		theme.onST(eventName, updateHeader, { optional: true });
	}

	// 5. Hide SillyTavern's default top bar while this theme is active.
	theme.setStyle("#top-bar", "display", "none");
	theme.setStyle("#top-settings-holder", "display", "none");

	applyAppearance();
	updateHeader();
}
