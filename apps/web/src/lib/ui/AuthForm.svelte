<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { GOOGLE_SIGN_IN_URL } from '#lib/api/client.js';
	import { m } from '#lib/i18n/index.js';
	import Button from '#lib/ui/Button.svelte';
	import GoogleMark from '#lib/ui/GoogleMark.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { account } from '#lib/ui/state/account.svelte.js';
	import { app } from '#lib/ui/state/app.svelte.js';
	import { AsyncState } from '#lib/ui/state/async.svelte.js';
	import TextField from '#lib/ui/TextField.svelte';

	// Sign-in and sign-up screens (SPEC.md › Screens): « Continuer avec Google », or e-mail and
	// password with one sentence per error, then the path once signed in. A learner who signs in knows the app: on a new device, the path opens
	// on the account's progress, not on the welcome screen.
	let { mode }: { mode: 'signIn' | 'signUp' } = $props();

	const signUp = $derived(mode === 'signUp');
	let email = $state('');
	let password = $state('');
	const submit = new AsyncState();

	async function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		const result = await submit.run(() =>
			signUp ? account.signUp(email, password) : account.signIn(email, password)
		);
		if (!result?.ok) return;
		app.updateSettings({ welcomed: true });
		await goto(resolve('/(tabs)'));
	}
</script>

<svelte:head>
	<title>{signUp ? m.auth.signUpTitle : m.auth.signInTitle} · {m.app.name}</title>
</svelte:head>

<header>
	<a class="back" href={resolve('/(tabs)/settings')} aria-label={m.auth.back}>
		<Icon name="back" size={28} />
	</a>
	<h1>{signUp ? m.auth.signUpTitle : m.auth.signInTitle}</h1>
</header>

<p class="intro">{signUp ? m.auth.signUpIntro : m.auth.signInIntro}</p>

<Button href={GOOGLE_SIGN_IN_URL} reload variant="secondary" wide class="google">
	<GoogleMark />
	{m.auth.google}
</Button>

<p class="or"><span>{m.auth.or}</span></p>

<form {onsubmit} aria-busy={submit.loading}>
	<TextField
		id="email"
		label={m.auth.email}
		type="email"
		autocomplete="email"
		required
		maxlength={254}
		bind:value={email}
	/>
	<TextField
		id="password"
		label={m.auth.password}
		type="password"
		autocomplete={signUp ? 'new-password' : 'current-password'}
		required
		minlength={signUp ? 8 : undefined}
		maxlength={128}
		hint={signUp ? m.auth.passwordHint : undefined}
		bind:value={password}
	/>

	<p class="error" role="alert">{submit.error ? m.errors[submit.error] : ''}</p>

	<Button type="submit" wide disabled={submit.loading}>
		{#if submit.loading}
			{m.auth.busy}
		{:else}
			{signUp ? m.auth.signUp : m.auth.signIn}
		{/if}
	</Button>
</form>

<p class="switch">
	{#if signUp}
		{m.auth.haveAccount} <a href={resolve('/(tabs)/signin')}>{m.auth.toSignIn}</a>
	{:else}
		{m.auth.noAccount} <a href={resolve('/(tabs)/signup')}>{m.auth.toSignUp}</a>
	{/if}
</p>

<style>
	header {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		margin: 0 0 var(--space-12) calc(-1 * var(--space-12));
	}

	h1 {
		margin: 0;
		font-size: var(--font-size-32);
	}

	.back {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		color: var(--color-text-muted);
		border-radius: 50%;
	}

	.back:hover {
		background: var(--color-surface-muted);
	}

	.intro {
		margin: 0 0 var(--space-24);
		color: var(--color-text-muted);
	}

	/* Its label holds on one line down to 320px wide; on white, it needs no large-text size. */
	:global(.button.google) {
		padding-inline: var(--space-16);
		font-size: var(--font-size-16);
	}

	/* « ou » between two rules. */
	.or {
		display: flex;
		align-items: center;
		gap: var(--space-16);
		margin: var(--space-20) 0;
		font-weight: 800;
		color: var(--color-text-muted);
	}

	.or::before,
	.or::after {
		content: '';
		flex: 1;
		border-top: 2px solid var(--color-border);
	}

	form {
		display: grid;
		gap: var(--space-20);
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

	.switch {
		margin: var(--space-24) 0 0;
		text-align: center;
		color: var(--color-text-muted);
	}

	.switch a {
		font-weight: 800;
		color: var(--color-accent-dark);
	}
</style>
