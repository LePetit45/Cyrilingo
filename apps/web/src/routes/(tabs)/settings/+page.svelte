<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getMessages, LOCALES, m } from '#lib/i18n/index.js';
	import Button from '#lib/ui/Button.svelte';
	import { hasVoice } from '#lib/ui/audio/voice.js';
	import ConfirmDialog from '#lib/ui/ConfirmDialog.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { account } from '#lib/ui/state/account.svelte.js';
	import { app } from '#lib/ui/state/app.svelte.js';
	import { AsyncState } from '#lib/ui/state/async.svelte.js';
	import { progressSync } from '#lib/ui/state/progress-sync.svelte.js';
	import Toggle from '#lib/ui/Toggle.svelte';

	// Settings (SPEC.md › Screens): the account (or an invitation to sign in), the interface
	// language, sound switches, progress reset (with a confirmation) and the about page, as grouped
	// lists of rows.
	let confirmingReset = $state(false);
	// Signed in, the reset goes to the account first, so it can fail (AC-25).
	const reset = new AsyncState();

	let confirmingDelete = $state(false);
	const accountAction = new AsyncState();
	/** The sentence shown once an account action succeeded, in the current language. */
	let accountDone = $state<() => string>(() => '');

	async function signOut() {
		const result = await accountAction.run(() => account.signOut());
		if (result?.ok) accountDone = () => m.account.signedOut;
	}

	async function deleteAccount() {
		const result = await accountAction.run(() => account.deleteAccount());
		if (result?.ok) accountDone = () => m.account.deleted;
	}

	/** « Mot de passe · Google »: how the account can sign in, once the API described it. */
	const signInMethods = $derived.by(() => {
		const details = account.details;
		if (!details) return '';
		return [
			details.hasPassword && m.account.withPassword,
			details.providers.includes('google') && m.account.withGoogle
		]
			.filter(Boolean)
			.join(' · ');
	});

	// The account's agent key (SPEC.md › MCP tools). The API keeps only its hash, so the key is in
	// clear only right after « Régénérer », while this page stays open; it is never stored.
	const agentKey = new AsyncState();
	let agentToken = $state('');
	let agentKeyCopied = $state(false);
	let confirmingRegenerate = $state(false);
	let agentHelpOpen = $state(false);
	const hasAgentToken = $derived(account.details?.hasAgentToken ?? false);
	// Asks before replacing unless the account is known to have no key yet.
	const mayReplaceKey = $derived(account.details?.hasAgentToken !== false);

	async function regenerateAgentKey() {
		agentKeyCopied = false;
		const result = await agentKey.run(() => account.regenerateAgentToken());
		if (result?.ok) agentToken = result.value.token;
	}

	async function copyAgentKey() {
		try {
			await navigator.clipboard.writeText(agentToken);
			agentKeyCopied = true;
		} catch {
			// No clipboard (refused, insecure context): the key stays selectable in its field.
			agentKeyCopied = false;
		}
	}

	function resetProgress() {
		void reset.run(() => progressSync.reset());
	}
</script>

<svelte:head>
	<title>{m.settings.title} · {m.app.name}</title>
</svelte:head>

<h1>{m.settings.title}</h1>

<section aria-labelledby="account-section" aria-busy={accountAction.loading}>
	<h2 id="account-section">{m.account.section}</h2>
	{#if account.signedIn}
		<div class="group">
			<div class="row static">
				<span class="label">{m.account.email}</span>
				<span class="value">{account.email}</span>
			</div>
			{#if signInMethods}
				<div class="row static">
					<span class="label">{m.account.signInWith}</span>
					<span class="value">{signInMethods}</span>
				</div>
			{/if}
			<a class="row" href={resolve('/(tabs)/settings/password')}>
				{account.details?.hasPassword === false ? m.account.setPassword : m.account.changePassword}
				<Icon name="forward" size={22} />
			</a>
			<button type="button" class="row" disabled={accountAction.loading} onclick={signOut}>
				{accountAction.loading ? m.auth.busy : m.account.signOut}
			</button>
			<button
				type="button"
				class="row danger"
				disabled={accountAction.loading}
				onclick={() => (confirmingDelete = true)}
			>
				{m.account.deleteAccount}
			</button>
		</div>
	{:else}
		<div class="group invite">
			<p>{m.account.guestInvite}</p>
			<div class="actions">
				<Button href={resolve('/(tabs)/signin')} wide>{m.account.signIn}</Button>
				<Button href={resolve('/(tabs)/signup')} variant="secondary" wide>
					{m.account.signUp}
				</Button>
			</div>
		</div>
	{/if}
	<p class="error" role="alert">{accountAction.error ? m.errors[accountAction.error] : ''}</p>
	<p class="status" role="status">{accountAction.status === 'success' ? accountDone() : ''}</p>
</section>

{#if account.signedIn}
	<section aria-labelledby="agent-section" aria-busy={agentKey.loading}>
		<div class="section-title">
			<h2 id="agent-section">{m.agent.section}</h2>
			<span class="help">
				<button
					type="button"
					class="help-button"
					aria-label={m.agent.help}
					aria-describedby="agent-help"
					aria-expanded={agentHelpOpen}
					onclick={() => (agentHelpOpen = !agentHelpOpen)}
					onblur={() => (agentHelpOpen = false)}
				>
					?
				</button>
				<span id="agent-help" role="tooltip" class="tooltip" class:open={agentHelpOpen}>
					{m.agent.helpText}
					<span class="address">{m.agent.serverAddress(`${page.url.origin}/mcp`)}</span>
				</span>
			</span>
		</div>
		<div class="group key-row">
			<input
				id="agent-key"
				aria-label={m.agent.key}
				readonly
				autocomplete="off"
				spellcheck="false"
				value={agentToken || (hasAgentToken ? '••••••••••••••••' : '')}
				placeholder={account.details ? m.agent.none : ''}
				onfocus={(event) => agentToken && event.currentTarget.select()}
			/>
			<button
				type="button"
				class="key-button icon"
				aria-label={agentKeyCopied ? m.agent.copied : m.agent.copy}
				title={agentKeyCopied ? m.agent.copied : m.agent.copy}
				disabled={!agentToken}
				onclick={copyAgentKey}
			>
				<Icon name={agentKeyCopied ? 'check' : 'copy'} size={20} />
			</button>
			<button
				type="button"
				class="key-button"
				disabled={agentKey.loading}
				onclick={() => (mayReplaceKey ? (confirmingRegenerate = true) : regenerateAgentKey())}
			>
				{agentKey.loading ? m.auth.busy : m.agent.regenerate}
			</button>
		</div>
		<p class="error" role="alert">{agentKey.error ? m.errors[agentKey.error] : ''}</p>
		<p class="status" role="status">{agentKeyCopied ? m.agent.copied : ''}</p>
	</section>
{/if}

<!-- The interface language (AC-65): each one named in itself, applied at once. -->
<section aria-labelledby="language-section">
	<h2 id="language-section">{m.settings.languageSection}</h2>
	<div class="group" role="radiogroup" aria-labelledby="language-section">
		{#each LOCALES as locale (locale)}
			<label class="row choice" lang={locale}>
				{getMessages(locale).settings.languageName}
				<input
					type="radio"
					name="language"
					value={locale}
					checked={app.locale === locale}
					onchange={() => app.updateSettings({ language: locale })}
				/>
			</label>
		{/each}
	</div>
</section>

<section aria-labelledby="sound-section">
	<h2 id="sound-section">{m.settings.soundSection}</h2>
	<div class="group">
		{#if hasVoice}
			<Toggle
				label={m.settings.sound}
				hint={m.settings.soundHint}
				checked={app.settings.sound}
				onchange={(sound) => app.updateSettings({ sound })}
			/>
		{/if}
		<Toggle
			label={m.settings.soundEffects}
			hint={m.settings.soundEffectsHint}
			checked={app.settings.soundEffects}
			onchange={(soundEffects) => app.updateSettings({ soundEffects })}
		/>
	</div>
</section>

<section aria-labelledby="progress-section" aria-busy={reset.loading}>
	<h2 id="progress-section">{m.settings.progressSection}</h2>
	<div class="group">
		<button
			type="button"
			class="row danger"
			disabled={reset.loading}
			onclick={() => (confirmingReset = true)}
		>
			{reset.loading ? m.auth.busy : m.settings.reset}
		</button>
	</div>
	<p class="error" role="alert">{reset.error ? m.errors[reset.error] : ''}</p>
	<p class="status" role="status">{reset.status === 'success' ? m.settings.resetDone : ''}</p>
</section>

<section aria-labelledby="app-section">
	<h2 id="app-section">{m.settings.appSection}</h2>
	<div class="group">
		<a class="row" href={resolve('/(tabs)/about')}>
			{m.settings.about}
			<Icon name="forward" size={22} />
		</a>
	</div>
</section>

<ConfirmDialog
	bind:open={confirmingDelete}
	title={m.account.deleteTitle}
	message={m.account.deleteMessage}
	confirmLabel={m.account.deleteConfirm}
	danger
	onconfirm={deleteAccount}
/>

<ConfirmDialog
	bind:open={confirmingRegenerate}
	title={m.agent.regenerateTitle}
	message={m.agent.regenerateMessage}
	confirmLabel={m.agent.regenerateConfirm}
	onconfirm={regenerateAgentKey}
/>

<ConfirmDialog
	bind:open={confirmingReset}
	title={m.settings.resetTitle}
	message={account.signedIn ? m.settings.resetMessageSignedIn : m.settings.resetMessage}
	confirmLabel={m.settings.resetConfirm}
	danger
	onconfirm={resetProgress}
/>

<style>
	h1 {
		margin: 0 0 var(--space-24);
		font-size: var(--font-size-32);
	}

	section {
		display: grid;
		gap: var(--space-8);
		margin-bottom: var(--space-24);
	}

	h2 {
		margin: 0 0 0 var(--space-4);
		font-size: var(--font-size-14);
		font-weight: 900;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}

	/* Rows framed together, with a separator between them. */
	.group {
		display: grid;
		overflow: hidden;
		background: var(--color-surface);
		border: 2px solid var(--color-border);
		border-radius: var(--radius-md);
	}

	.group > :global(* + *) {
		border-top: 2px solid var(--color-border);
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-16);
		min-height: 3.5rem;
		padding: var(--space-12) var(--space-20);
		font: inherit;
		font-weight: 800;
		text-align: left;
		text-decoration: none;
		color: var(--color-text);
		background: none;
		border: none;
		cursor: pointer;
	}

	.row :global(svg) {
		flex: none;
		color: var(--color-text-faint);
	}

	.row:hover:not(.static, :disabled) {
		background: var(--color-surface-muted);
	}

	.row:disabled {
		color: var(--color-text-faint);
		cursor: wait;
	}

	/* Rows following each other in a group are separated, like the switches. */
	.group > .row + .row {
		border-top: 2px solid var(--color-border);
	}

	.static {
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: var(--space-2);
		cursor: default;
	}

	.label {
		font-size: var(--font-size-14);
		font-weight: 700;
		color: var(--color-text-muted);
	}

	/* A long e-mail wraps instead of widening the page. */
	.value {
		max-width: 100%;
		overflow-wrap: anywhere;
	}

	/* A section heading with the « ? » that explains it, on hover, on focus or on a tap. */
	.section-title {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-8);
	}

	.help {
		display: inline-flex;
	}

	.help-button {
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		font: inherit;
		font-size: var(--font-size-14);
		font-weight: 900;
		color: var(--color-text-muted);
		background: var(--color-surface);
		border: 2px solid var(--color-border-dark);
		border-radius: 50%;
		cursor: help;
	}

	.tooltip {
		position: absolute;
		top: calc(100% + var(--space-8));
		left: 0;
		z-index: 1;
		display: none;
		width: max-content;
		max-width: min(20rem, 100%);
		padding: var(--space-10) var(--space-14);
		font-size: var(--font-size-14);
		font-weight: 700;
		color: var(--color-surface);
		background: var(--color-text);
		border-radius: var(--radius-sm);
	}

	/* The address, on a line of its own, wraps anywhere rather than widening the bubble. */
	.address {
		display: block;
		margin-top: var(--space-6);
		overflow-wrap: anywhere;
	}

	.help:hover .tooltip,
	.help-button:focus-visible + .tooltip,
	.tooltip.open {
		display: block;
	}

	/* The key, then its two buttons, on one line in a frame like the other groups. */
	.key-row {
		display: flex;
		align-items: center;
		gap: var(--space-8);
		padding: var(--space-8);
	}

	/* The key is long and has no spaces: it scrolls inside its field instead of widening the page. */
	.key-row input {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 2.75rem;
		padding: var(--space-4) var(--space-12);
		font-family: var(--font-mono);
		font-size: var(--font-size-16);
		color: var(--color-text);
		background: var(--color-surface-muted);
		border: 2px solid transparent;
		border-radius: var(--radius-sm);
	}

	.key-row input::placeholder {
		font-family: var(--font-sans);
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.key-row input:focus {
		border-color: var(--color-accent);
		background: var(--color-surface);
	}

	.key-button {
		flex: none;
		min-height: 2.75rem;
		padding: 0 var(--space-14);
		font: inherit;
		font-size: var(--font-size-15);
		font-weight: 800;
		color: var(--color-accent-dark);
		background: var(--color-surface);
		border: 2px solid var(--color-border-dark);
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	.key-button.icon {
		display: grid;
		place-items: center;
		width: 2.75rem;
		padding: 0;
	}

	.key-button:hover:not(:disabled) {
		background: var(--color-surface-muted);
	}

	.key-button:disabled {
		color: var(--color-text-faint);
		cursor: not-allowed;
	}

	/* A language to pick: its name, then a round mark, filled when it is the current one. */
	.choice input {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.75rem;
		height: 1.75rem;
		margin: 0;
		appearance: none;
		background: var(--color-surface);
		border: 2px solid var(--color-border-dark);
		border-radius: 50%;
		cursor: pointer;
	}

	.choice input:checked {
		border-color: var(--color-accent);
	}

	.choice input:checked::after {
		content: '';
		width: 0.875rem;
		height: 0.875rem;
		background: var(--color-accent);
		border-radius: 50%;
	}

	.choice:has(input:checked) {
		color: var(--color-accent-dark);
	}

	.invite {
		gap: var(--space-16);
		padding: var(--space-20);
	}

	.invite > :global(* + *) {
		border-top: none;
	}

	.invite p {
		margin: 0;
		font-weight: 700;
	}

	.actions {
		display: grid;
		gap: var(--space-12);
	}

	.error {
		margin: 0;
		padding: var(--space-12) var(--space-16);
		font-weight: 700;
		color: var(--color-error-dark);
		background: var(--color-error-light);
		border-radius: var(--radius-sm);
	}

	.error:empty {
		display: none;
	}

	.danger {
		color: var(--color-error-dark);
	}

	.status {
		min-height: 1.5em;
		margin: 0;
		text-align: center;
		font-weight: 700;
		color: var(--color-success-dark);
	}

	.status:empty {
		display: none;
	}
</style>
