function initializeTranscript(theme) {
	const chat = theme.element("#chat");
	const messageSelector =
		'.mes[mesid]:is([is_user="true"], [is_user="false"]):not(.smallSysMes, .toolCall, [ch_name="SillyTavern System"], [type="narrator"], [type="comment"])';

	// ST uses comment for both notes with a forced avatar and quiet character replies.
	const systemSelector =
		'.mes[mesid][is_user="false"]:not(.toolCall):is([type="narrator"], [type="generic"], [type="empty"], [type="comment"][force_avatar="true"], [ch_name="SillyTavern System"][is_system="true"]:not([type]:not([type=""])))';

	function getRunKey(row, context) {
		if (row.matches(systemSelector)) return "system";
		if (!row.matches(messageSelector)) return null;

		// Different group members can share a name, so include the rendered avatar.
		const avatar = row
			.querySelector(".mesAvatarWrapper .avatar img")
			?.getAttribute("src");
		const sentAt = context.chat?.[Number(row.getAttribute("mesid"))]?.send_date;
		const day =
			sentAt == null
				? null
				: context.timestampToMoment?.(sentAt)?.format("YYYY-MM-DD");
		return JSON.stringify([
			row.getAttribute("is_user"),
			row.getAttribute("ch_name"),
			avatar,
			day,
		]);
	}

	function updateRuns() {
		const rows = Array.from(chat.children);
		const context = theme.st.getContext();
		const runKeys = rows.map((row) => getRunKey(row, context));
		rows.forEach((row, index) => {
			const key = runKeys[index];
			if (key === null) {
				row.removeAttribute("data-gm-message");
				return;
			}
			const continues = key === runKeys[index - 1];
			const followed = key === runKeys[index + 1];
			const position =
				key === "system"
					? key
					: continues
						? followed
							? "middle"
							: "last"
						: followed
							? "first"
							: "single";
			if (row.dataset.gmMessage !== position) row.dataset.gmMessage = position;
		});
	}

	theme.observe(
		chat,
		{
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: [
				"mesid",
				"ch_name",
				"is_user",
				"is_system",
				"type",
				"force_avatar",
				"timestamp",
				"src",
			],
		},
		(records) => {
			// Streaming writes inside the text bubble do not affect sender grouping.
			if (
				records.some(
					({ target, type }) =>
						target === chat ||
						(type === "attributes" && target.parentElement === chat) ||
						target.closest?.(".mesAvatarWrapper"),
				)
			)
				updateRuns();
		},
	);
	theme.addCleanup(() => {
		for (const row of chat.querySelectorAll(":scope > [data-gm-message]"))
			row.removeAttribute("data-gm-message");
	});
	updateRuns();
	return chat;
}

function initializePersonaControls(theme, panel) {
	if (!panel) return;
	const connections = panel.querySelector("#persona_connections_buttons");
	if (connections) {
		const buttons = [...connections.querySelectorAll(":scope > .menu_button")];
		function syncLocks() {
			for (const button of buttons) {
				const pressed = String(button.classList.contains("locked"));
				if (button.getAttribute("aria-pressed") !== pressed) {
					theme.setAttribute(button, "aria-pressed", pressed);
				}
			}
		}
		for (const button of buttons) theme.setAttribute(button, "role", "button");
		theme.observe(
			connections,
			{ subtree: true, attributes: true, attributeFilter: ["class"] },
			syncLocks,
		);
		syncLocks();
	}
}

function initializeSliderStyles(theme, panel) {
	if (!panel) return;
	const selector = 'input[type="range"]';
	function updateSlider(slider) {
		const min = Number(slider.min || 0);
		const max = Number(slider.max || 100);
		const fraction = max > min ? (slider.valueAsNumber - min) / (max - min) : 0;
		const position = `${Math.min(1, Math.max(0, fraction)) * 100}%`;
		if (slider.style.getPropertyValue("--gm-slider-position") !== position) {
			theme.setStyle(slider, "--gm-slider-position", position);
		}
	}
	function refreshSliders() {
		panel.querySelectorAll(selector).forEach(updateSlider);
	}

	theme.on(panel, "input change", ({ target }) => {
		if (target.matches(selector)) updateSlider(target);
	});
	theme.observe(
		panel,
		{
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["min", "max", "value"],
		},
		refreshSliders,
	);
	theme.onST("settingsUpdated", refreshSliders, { optional: true });
	refreshSliders();
}

export async function execute(theme) {
	const root = theme.element("#gm-shell");
	const chat = initializeTranscript(theme);
	const find = (selector) => root.querySelector(selector);
	const settings = find("#gm-settings"),
		profile = find("#gm-profile"),
		appearance = find("#gm-appearance");
	const promptEditor = document.getElementById(
		"completion_prompt_manager_popup",
	);
	const characterEditor = document.getElementById("character_popup");
	const compactLayout = matchMedia("(max-width: 1000px)");
	const options = theme.settings.get({
		collapsed: false,
		palette: "google",
		background: false,
	});
	const panels = theme.st.listPanels();
	const categories = new Map();
	const labels = {
		responseSettings: "Generation",
		connectionSettings: "Connections",
		advancedFormatting: "Prompts & formatting",
		worldInfo: "Lorebooks",
		userSettings: "Interface & behavior",
		backgrounds: "Backgrounds",
		extensions: "Extensions",
		personas: "Personas",
		characters: "Contacts & groups",
	};
	let returnFocus;
	let avatarRevision = 0;
	function avatarSource(source) {
		if (!avatarRevision || /^(data:|blob:)/i.test(source)) return source;
		const url = new URL(source, document.baseURI);
		url.searchParams.set("gm-avatar", String(avatarRevision));
		return url.href;
	}

	function closeOverlays() {
		settings.hidden = profile.hidden = appearance.hidden = true;
		find("#gm-profile-button").setAttribute("aria-expanded", "false");
	}
	function openOverlay(element, focusTarget) {
		returnFocus = document.activeElement;
		closeOverlays();
		element.hidden = false;
		focusTarget?.focus();
	}
	function closeAndFocus() {
		closeOverlays();
		if (returnFocus?.isConnected) returnFocus.focus();
	}
	function setNavigation(open, save = false) {
		theme.setAttribute(
			document.body,
			"data-gm-navigation",
			open ? "open" : "closed",
		);
		find("#gm-menu").setAttribute("aria-expanded", String(open));
		find("#gm-sidebar").inert = !open;
		find("#gm-nav-backdrop").hidden = !open;
		if (save) {
			options.collapsed = !open;
			theme.settings.set({ collapsed: !open });
		}
	}
	function applyAppearance() {
		const google = {
			text: "#e3e3e3",
			muted: "#a9adb3",
			surface: "#202124",
			chatSurface: "#202124",
			accent: "#a8c7fa",
			border: "#414448",
			userSurface: "#b9ccf1",
			characterSurface: "#343b48",
		};
		theme.appearance.override(
			options.palette === "google"
				? google
				: Object.fromEntries(Object.keys(google).map((key) => [key, null])),
		);
		theme.setAttribute(
			document.body,
			"data-gm-background",
			String(options.background),
		);
		theme.setAttribute(document.body, "data-gm-palette", options.palette);
		find("#gm-palette").value = options.palette;
		find("#gm-background").checked = options.background;
	}
	function revealSettingsTab(button = find("#gm-settings-tabs .is-selected")) {
		if (compactLayout.matches && !settings.hidden)
			button?.scrollIntoView({ block: "nearest", inline: "nearest" });
	}
	const workspace = theme.createPanelWorkspace({
		target: find("#gm-settings-panels"),
		onSelect(entry) {
			find("#gm-settings-title").textContent = entry.button.textContent;
			revealSettingsTab(entry.button);
		},
	});
	for (const descriptor of panels) {
		const button = document.createElement("button");
		button.type = "button";
		button.textContent = labels[descriptor.key] || descriptor.label;
		find("#gm-settings-tabs").append(button);
		theme.ownElement(button);
		workspace.add({ panel: descriptor.element, button });
		categories.set(descriptor.key, descriptor.element);
	}
	initializePersonaControls(theme, categories.get("personas"));
	for (const [key, selector] of [
		["personas", ".persona_management_global_settings"],
		["userSettings", '[name="themeToggles"]'],
		["worldInfo", "#wiCheckboxes"],
		[
			"extensions",
			'label:is([for="extensions_notify_updates"], [for="extensions_autoconnect"])',
		],
	]) {
		const controls =
			categories
				.get(key)
				?.querySelectorAll(`${selector} input[type="checkbox"]`) ?? [];
		for (const checkbox of controls)
			theme.setAttribute(checkbox, "role", "switch");
	}
	initializeSliderStyles(theme, categories.get("responseSettings"));
	initializeSliderStyles(theme, categories.get("userSettings"));
	initializeSliderStyles(theme, categories.get("worldInfo"));
	initializeSliderStyles(theme, characterEditor);
	theme.on(document, "select2:open", ({ target }) => {
		const panel = target.closest("#gm-settings-panels > .drawer-content");
		if (
			![
				"rm_api_block",
				"AdvancedFormatting",
				"left-nav-panel",
				"WorldInfo",
				"right-nav-panel",
			].includes(panel?.id) &&
			!promptEditor?.contains(target) &&
			!characterEditor?.contains(target)
		)
			return;

		// Select2 attaches the searchable menu to the body. Style this instance's menu.
		const menu = $(target).data("select2")?.dropdown?.$dropdownContainer?.[0];
		if (menu && !menu.classList.contains("gm-settings-select2-menu")) {
			theme.setClass(menu, "gm-settings-select2-menu");
		}
	});
	workspace.selectFirst();
	function openPanel(key) {
		const panel = categories.get(key);
		if (!panel) return;
		workspace.select(panel);
		openOverlay(settings, find("#gm-settings-close"));
		revealSettingsTab();
		if (compactLayout.matches) setNavigation(false);
	}
	theme.on(root, "click", (event) => {
		const button = event.target.closest("[data-gm-panel]");
		if (button) openPanel(button.dataset.gmPanel);
	});
	const welcomePanels = new Map([
		["sys-settings-button", "connectionSettings"],
		["rightNavHolder", "characters"],
		["extensions-settings-button", "extensions"],
	]);
	theme.on(chat, "click", (event) => {
		const shortcut = event.target.closest(
			'.mes[type="welcome_prompt"] .drawer-opener',
		);
		const panel = welcomePanels.get(shortcut?.dataset.target);
		if (!panel) return;
		event.preventDefault();
		event.stopPropagation();
		openPanel(panel);
	});
	theme.on(find("#gm-menu"), "click", () =>
		setNavigation(
			document.body.dataset.gmNavigation !== "open",
			!compactLayout.matches,
		),
	);
	theme.on(find("#gm-nav-backdrop"), "click", () => setNavigation(false));
	theme.on(find("#gm-back"), "click", () => setNavigation(true));
	theme.on(find("#gm-settings-close"), "click", closeAndFocus);
	theme.on(find("#gm-appearance-close"), "click", closeAndFocus);
	theme.on(find("#gm-profile-close"), "click", closeAndFocus);
	for (const overlay of [settings, appearance])
		theme.on(overlay, "click", (event) => {
			if (event.target === overlay) closeAndFocus();
		});
	theme.on(find("#gm-profile-button"), "click", () => {
		if (!profile.hidden) return closeAndFocus();
		openOverlay(profile, find("#gm-profile-close"));
		find("#gm-profile-button").setAttribute("aria-expanded", "true");
	});
	function openAppearance() {
		openOverlay(appearance, find("#gm-palette"));
	}
	theme.on(find("#gm-appearance-button"), "click", openAppearance);
	// theme.on(find("#gm-profile-appearance"), "click", openAppearance);
	theme.on(find("#gm-palette"), "change", (event) => {
		options.palette = event.target.value;
		theme.settings.set({ palette: options.palette });
		applyAppearance();
	});
	theme.on(find("#gm-background"), "change", (event) => {
		options.background = event.target.checked;
		theme.settings.set({ background: options.background });
		applyAppearance();
	});
	theme.on(find("#gm-connection"), "click", () =>
		openPanel("connectionSettings"),
	);
	theme.on(find("#gm-chat-details"), "click", () => openPanel("characters"));
	// theme.on(find("#gm-chat-actions"), "click", () => $("#options_button").trigger("click"));
	theme.on(find("#gm-home"), "click", () => {
		// ST's own close action opens its real welcome screen.
		const action = document.querySelector("#option_close_chat");
		if (action && theme.st.getContext().chatId !== undefined)
			$(action).trigger("click");
		closeOverlays();
		setNavigation(false);
	});
	function update() {
		const persona = theme.st.getPersona();
		const context = theme.st.getContext();
		const conversation = theme.st.getConversation();
		const status = theme.st.getStatus();
		const active = context.chatId !== undefined && context.chatId !== null;
		const conversationKind = active
			? conversation.isGroup
				? "group"
				: "single"
			: null;
		if (chat.getAttribute("data-gm-conversation") !== conversationKind) {
			theme.setAttribute(chat, "data-gm-conversation", conversationKind);
		}
		find("#gm-profile-image").src = avatarSource(persona.avatarUrl);
		find("#gm-persona-name").textContent = persona.name;
		find("#gm-chat-name").textContent = active ? conversation.name : "Welcome";
		find("#gm-chat-status").textContent = active
			? status.generating
				? "Generating…"
				: conversation.isGroup
					? "Group conversation"
					: "Conversation"
			: "Choose a conversation to get started";
		// find("#gm-chat-actions").disabled = !active;
		find("#gm-connection").textContent =
			status.connection && status.connection !== "no_connection"
				? status.connection
				: "Connect";
		const list = find("#gm-persona-list");
		list.replaceChildren();
		for (const item of theme.st.listPersonas()) {
			const button = document.createElement("button");
			button.type = "button";
			button.dataset.persona = item.avatar;
			button.setAttribute(
				"aria-pressed",
				String(item.avatar === persona.avatar),
			);
			const image = document.createElement("img");
			image.src = avatarSource(item.avatarUrl);
			image.alt = "";
			const name = document.createElement("span");
			name.textContent = item.name;
			button.append(image, name);
			list.append(button);
		}
	}
	theme.on(find("#gm-persona-list"), "click", async (event) => {
		const button = event.target.closest("[data-persona]");
		if (!button) return;
		button.disabled = true;
		try {
			await theme.st.selectPersona(button.dataset.persona);
			if (theme.active) update();
		} catch {
			if (theme.active)
				find("#gm-profile-error").textContent =
					"Could not switch persona. Open Manage personas to try again.";
		} finally {
			if (theme.active && button.isConnected) button.disabled = false;
		}
	});
	theme.on(document, "click", (event) => {
		if (
			!profile.hidden &&
			!profile.contains(event.target) &&
			!find("#gm-profile-button").contains(event.target)
		)
			closeAndFocus();
	});
	theme.on(document, "keydown", (event) => {
		if (
			event.target.closest?.(
				".gm-settings-select2-menu, .select2-container--open, dialog[open]",
			)
		)
			return;
		const editingPrompt =
			!settings.hidden && promptEditor?.classList.contains("openDrawer");
		const editingCharacter =
			!settings.hidden && characterEditor?.getClientRects().length;
		if (event.key === "Escape" && editingPrompt) {
			const close =
				promptEditor.querySelector("#completion_prompt_manager_popup_inspect")
					?.style.display === "flex"
					? "#completion_prompt_manager_popup_close_button"
					: "#completion_prompt_manager_popup_entry_form_close";
			promptEditor.querySelector(close)?.click();
			event.preventDefault();
			return;
		}
		if (event.key === "Escape" && editingCharacter) {
			characterEditor.querySelector("#character_cross")?.click();
			categories.get("characters")?.querySelector("#advanced_div")?.focus();
			event.preventDefault();
			return;
		}
		const editor = editingPrompt
			? promptEditor
			: editingCharacter
				? characterEditor
				: null;
		const modal =
			editor ??
			(!settings.hidden ? settings : !appearance.hidden ? appearance : null);
		if (event.key === "Escape" && (modal || !profile.hidden)) {
			event.preventDefault();
			closeAndFocus();
		}
		if (event.key === "Tab" && modal) {
			const controls = [
				...modal.querySelectorAll(
					'button, input, select, textarea, a[href], [tabindex="0"]',
				),
			].filter(
				(element) =>
					!element.disabled &&
					!element.matches(".select2-hidden-accessible, [tabindex='-1']") &&
					element.getClientRects().length &&
					getComputedStyle(element).visibility === "visible",
			);
			const first = controls[0],
				last = controls.at(-1);
			if (editor && first && !modal.contains(document.activeElement)) {
				event.preventDefault();
				(event.shiftKey ? last : first).focus();
			} else if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last?.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first?.focus();
			}
		}
	});
	function refreshAvatars() {
		avatarRevision = Math.max(Date.now(), avatarRevision + 1);
		update();
	}
	for (const name of [
		"settingsUpdated",
		"personaChanged",
		"generationStarted",
		"generationEnded",
		"generationStopped",
		"onlineStatusChanged",
	])
		theme.onST(name, update, { optional: true });
	theme.onST("personaUpdated", refreshAvatars, { optional: true });

	// ST rebuilds this list after avatar uploads, including same-file overwrites
	// which do not emit PERSONA_UPDATED. Observe ST's list, never our own images.
	const avatarList = document.getElementById("user_avatar_block");
	if (avatarList)
		theme.observe(
			avatarList,
			{
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ["src"],
			},
			refreshAvatars,
		);
	theme.onST(
		"chatChanged",
		() => {
			update();
			closeOverlays();
			if (compactLayout.matches) setNavigation(false);
		},
		{ optional: true },
	);
	theme.setStyle("#top-bar", "display", "none");
	theme.setStyle("#top-settings-holder", "display", "none");
	function syncLayout() {
		setNavigation(!options.collapsed && !compactLayout.matches);
		revealSettingsTab();
	}
	compactLayout.addEventListener("change", syncLayout);
	theme.addCleanup(() =>
		compactLayout.removeEventListener("change", syncLayout),
	);
	syncLayout();
	applyAppearance();
	update();
}
