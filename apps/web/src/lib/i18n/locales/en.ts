// English UI strings, typed against the French reference catalog: a missing or extra string is a
// compile error (SPEC.md › UI › Languages). Learner-facing text is allowed in English here only
// (see AGENTS.md). British spelling; curly quotes and apostrophes.
import type { Messages } from '../index.js';

export const en: Messages = {
	app: {
		name: 'Cyrilingo',
		tagline: 'Learn to read the Bulgarian Cyrillic alphabet.'
	},
	nav: {
		label: 'Main navigation',
		path: 'Path',
		alphabet: 'Alphabet',
		review: 'Review',
		lists: 'Lists',
		more: 'More'
	},
	common: {
		close: 'Close',
		cancel: 'Cancel',
		continue: 'Continue',
		listen: 'Listen',
		listenSlowly: 'Listen slowly',
		loading: 'Loading…',
		quote: (text: string) => `“${text}”`
	},
	errorPage: {
		title: 'Oops!',
		notFound: 'This page doesn’t exist. Check the address, or go back to the path.',
		lessonNotFound: 'This lesson doesn’t exist. Pick one on the path.',
		unexpected: 'Something unexpected went wrong. Reload the page, or go back to the path.',
		backHome: 'Back to the path'
	},
	welcome: {
		title: 'Welcome to Cyrilingo!',
		lines: [
			'In 10 short lessons, you will learn to read the Bulgarian alphabet.',
			'Each lesson shows you 3 new letters, then has you read real words.',
			'At the end of the path, the Preslav Trial awaits… with a diploma to win!'
		],
		start: 'Let’s go!'
	},
	home: {
		title: 'Your path',
		start: 'Start',
		lettersRead: (count: number, total: number) => `${count} of ${total} letters read`,
		section: (number: number, letters: number) => `Section ${number} · ${letters} letters`,
		lesson: (number: number) => `Lesson ${number}`,
		lessonStates: {
			completed: 'Completed',
			suggested: 'Up next',
			notDone: 'Not done yet'
		},
		exam: 'The Preslav Trial',
		examHint: 'The final exam: 30 questions on every letter.',
		examPassed: 'Passed!',
		allDone: 'You have completed every lesson. The final exam awaits!',
		allDoneAndPassed: 'You have done it all. Well done, holy master of Cyrillic!',
		progressTitle: 'Your progress',
		lettersReadShort: (total: number) => `/ ${total} letters read`,
		freeReview: 'Free review',
		freeReviewText: 'Go over the letters you have already seen, no pressure.',
		freeReviewHint: 'Complete a lesson to unlock free review.',
		review: 'Review',
		syncing: 'Syncing…',
		syncError: 'Your progress could not be synced. It is still saved on this device.',
		syncRetry: 'Try again'
	},
	card: {
		letter: 'Letter',
		readAs: 'Reads',
		official: (spelling: string) => `official: ${spelling}`,
		sound: 'The sound',
		examples: 'Examples',
		note: 'Good to know',
		standardShape: 'Outside Bulgaria (in Russian, for example), the lowercase is often written:',
		taughtAs: (combination: string) => `Learned with О: ${combination}`,
		next: 'Next',
		start: 'On to the questions!',
		position: (index: number, total: number) => `Letter ${index} of ${total}`
	},
	question: {
		letterToSound: 'How do you read this letter?',
		soundToLetter: 'Which letter makes this sound?',
		readWord: 'Read this word',
		readSyllable: 'Read this syllable',
		answerLabel: 'Your reading, in Latin letters',
		answerPlaceholder: 'Type what you read',
		check: 'Check',
		dontKnow: 'I don’t know',
		keyHint: 'Tip: keys 1 to 4 to answer',
		readAloud: 'Read this word aloud',
		readAloudHint: 'Tap the microphone, read the word, then tap it again.',
		startRecording: 'Speak',
		stopRecording: 'Stop',
		listening: 'Listening…',
		analyzing: 'Checking your reading…',
		cantSpeak: 'I can’t speak now'
	},
	feedback: {
		correct: ['Well done!', 'Excellent!', 'Perfect!', 'Nice one!', 'Great!'],
		wrong: 'Not quite…',
		announceCorrect: 'Correct answer.',
		announceWrong: 'Wrong answer.',
		dontKnow: 'Here is the answer',
		answer: 'Answer:',
		yourAnswer: 'Your answer:',
		meaning: 'Meaning:',
		heard: 'I heard:',
		notHeard: 'I didn’t hear anything',
		notHeardHint: 'Move closer to the microphone and try again.',
		retry: 'Try again',
		passed: 'Let’s move on, no penalty.',
		unavailableTitle: 'Reading aloud unavailable',
		unavailable: {
			service:
				'Your reading cannot be checked right now. The lesson goes on without reading aloud.',
			quota:
				'You have made a lot of read-aloud attempts in the last 24 hours. The lesson goes on without them.',
			denied:
				'The microphone is blocked. Allow it in your browser settings to read aloud. The lesson goes on without it.',
			missing: 'No microphone is available on this device. The lesson goes on without it.'
		}
	},
	keyboard: {
		label: 'Keyboard',
		layout: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
		backspace: 'Delete'
	},
	session: {
		quit: 'Quit',
		quitTitle: 'Quit the lesson?',
		quitMessage: 'Your progress in this lesson will be lost.',
		quitConfirm: 'Quit',
		quitCancel: 'Stay',
		progress: 'Progress'
	},
	summary: {
		lessonTitle: 'Lesson complete!',
		reviewTitle: 'Review complete!',
		firstTry: 'First try',
		percent: (value: number) => `${value}%`,
		lettersRead: 'Letters read',
		newLetters: (count: number) => `You can now read ${count} more letters.`,
		learned: 'Letters learned',
		missed: 'Letters to go over',
		noMiss: 'Not a single mistake, hats off!',
		next: 'Continue',
		replay: 'Play again',
		home: 'Home',
		readAloudInvite: 'With an account, you also read words aloud during lessons.',
		readAloudSignIn: 'Sign in'
	},
	review: {
		title: 'Free review',
		empty: 'Complete at least one lesson to review.',
		quitTitle: 'Quit the review?',
		quitMessage: 'This review will not be saved.',
		backHome: 'Back to the path'
	},
	exam: {
		title: 'The Preslav Trial',
		intro:
			'In Preslav, more than a thousand years ago, scholars shaped the Cyrillic alphabet. Now it is your turn to prove yourself!',
		rules: 'One question per letter, mostly words to read. No hints, no second chances.',
		questions: 'Questions',
		toPass: 'To pass',
		correct: 'Correct answers',
		start: 'Start the trial',
		quitTitle: 'Give up the trial?',
		quitMessage: 'Your answers in this trial will be lost.',
		passedTitle: 'Trial passed!',
		failedTitle: 'Almost!',
		score: (correct: number, total: number) => `${correct}/${total}`,
		failedHint: 'Review a little and try your luck again!',
		retry: 'Take the trial again',
		seeDiploma: 'See my diploma',
		backHome: 'Back to the path'
	},
	diploma: {
		heading: 'Diploma',
		school: 'The Supreme School of Cyrilingo',
		awardedTo: 'awards',
		defaultName: 'you',
		theTitle: 'the title of',
		signature: 'Преслав',
		title: 'Absolute Holy Master of Cyrillic',
		nameLabel: 'Your first name (it is not saved)',
		namePlaceholder: 'Your first name',
		date: (date: Date) =>
			date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
		backHome: 'Back to the path'
	},
	lists: {
		title: 'My lists',
		intro: 'Keep the words you want to see again, then review them whenever you like.',
		guestInvite: 'Sign in to make your word lists and review them.',
		signIn: 'Sign in',
		signUp: 'Create an account',
		loading: 'Loading your lists…',
		none: 'You don’t have a list yet.',
		emptyList: 'This list is empty. Add words from a lesson.',
		wordCount: (count: number) => `${count} word${count === 1 ? '' : 's'}`,
		create: 'Create a list',
		nameHint: '1 to 40 characters.',
		createSubmit: 'Create',
		created: (name: string) => `List “${name}” created.`,
		retry: 'Try again',
		back: 'Back to my lists',
		notFound: 'This list does not exist, or no longer does.',
		review: 'Review my list',
		rename: 'Rename',
		renameTitle: 'Rename the list',
		name: 'List name',
		save: 'Save',
		renamed: 'List renamed.',
		delete: 'Delete the list',
		deleteTitle: 'Delete this list?',
		deleteMessage: (name: string) =>
			`The list “${name}” and all its words will be erased. This cannot be undone.`,
		deleteConfirm: 'Delete',
		removeWord: (word: string) => `Remove “${word}” from the list`,
		wordRemoved: (word: string) => `“${word}” removed from the list.`,
		wordsTitle: 'Words',
		reviewTitle: 'Review my list',
		reviewEmpty: 'This list is empty: add words from a lesson to review it.',
		reviewQuitTitle: 'Quit the review?',
		reviewQuitMessage: 'This review will not be saved.',
		addToList: 'Add to a list',
		addTitle: (word: string) => `Add “${word}” to a list`,
		addTo: 'Tap a list to add the word to it, or to take it out:',
		inList: 'In the list',
		add: 'Add',
		remove: 'Remove',
		newListName: (number: number) => (number === 1 ? 'New list' : `New list ${number}`)
	},
	alphabet: {
		title: 'The alphabet',
		learnedCount: (count: number, total: number) =>
			`${count} letter${count === 1 ? '' : 's'} of ${total} learned`,
		learned: 'learned',
		notLearned: 'not learned yet',
		none: 'No letters learned yet.'
	},
	settings: {
		title: 'Settings',
		languageSection: 'Language',
		languageName: 'English',
		languageLabel: 'Interface language',
		soundSection: 'Sounds',
		progressSection: 'Progress',
		appSection: 'App',
		sound: 'Voice',
		soundHint: 'Pronunciation of letters and words.',
		soundEffects: 'Sound effects',
		soundEffectsHint: 'Short sounds for right and wrong answers.',
		reset: 'Reset my progress',
		resetTitle: 'Start over?',
		resetMessage: 'Your completed lessons and your passed trial will be erased.',
		resetMessageSignedIn:
			'Your completed lessons and your passed trial will be erased from your account, on all your devices.',
		resetConfirm: 'Erase everything',
		resetDone: 'Your progress has been reset.',
		about: 'About Cyrilingo'
	},
	auth: {
		signInTitle: 'Sign in',
		signUpTitle: 'Create an account',
		signInIntro: 'Sign in to keep your progress on all your devices.',
		signUpIntro:
			'An account keeps your progress on all your devices. It stays optional: the whole course works without one.',
		email: 'E-mail address',
		password: 'Password',
		passwordHint: '8 to 128 characters.',
		signIn: 'Sign in',
		signUp: 'Create my account',
		google: 'Continue with Google',
		or: 'or',
		busy: 'One moment…',
		noAccount: 'No account yet?',
		toSignUp: 'Create one here',
		haveAccount: 'Already have an account?',
		toSignIn: 'Sign in',
		back: 'Back to the settings'
	},
	google: {
		title: 'Sign in with Google',
		finishing: 'Signing in with Google…',
		passwordRemovedTitle: 'Your account is linked to Google',
		passwordRemoved:
			'This account had been created with a password, without the address being verified. For your security, that password has been removed and your other devices have been signed out. From now on, sign in with Google, or choose a new password.',
		choosePassword: 'Choose a password',
		retry: 'Try again',
		backToSignIn: 'Back to sign-in',
		errors: {
			google_failed: 'Signing in with Google did not work. Try again.',
			google_unverified:
				'Google has not verified this e-mail address. Verify it in your Google account, or create an account with a password.',
			google_unavailable:
				'Signing in with Google is not available right now. Use your e-mail address and a password.',
			google_cancelled: 'Signing in with Google was cancelled.'
		}
	},
	account: {
		section: 'Account',
		guestInvite: 'Sign in to keep your progress on all your devices.',
		signIn: 'Sign in',
		signUp: 'Create an account',
		email: 'E-mail address',
		signInWith: 'Signs in with',
		withPassword: 'Password',
		withGoogle: 'Google',
		checking: 'Checking your account…',
		changePassword: 'Change my password',
		setPassword: 'Choose a password',
		signOut: 'Sign out',
		signedOut: 'Signed out on this device.',
		deleteAccount: 'Delete my account',
		deleteTitle: 'Delete your account?',
		deleteMessage:
			'Your account and everything in it will be erased for good, on all your devices.',
		deleteConfirm: 'Delete for good',
		deleted: 'Your account has been deleted.'
	},
	agent: {
		section: 'MCP key',
		help: 'What is this key for?',
		helpText:
			'It lets an MCP-compatible AI assistant use Cyrilingo on your behalf. It is only shown right after you regenerate it.',
		serverAddress: (url: string) => `Server address: ${url}`,
		key: 'Key for an AI agent',
		none: 'No key',
		copy: 'Copy the key',
		copied: 'Key copied.',
		regenerate: 'Regenerate',
		regenerateTitle: 'Regenerate the key?',
		regenerateMessage:
			'The old key will stop working at once: agents using it will need the new one.',
		regenerateConfirm: 'Regenerate'
	},
	password: {
		title: 'Password',
		current: 'Current password',
		next: 'New password',
		save: 'Save',
		saved: 'Your password has been changed. Your other devices have been signed out.',
		back: 'Back to the settings'
	},
	errors: {
		invalid_credentials: 'Wrong e-mail or password.',
		email_taken: 'An account already exists with this address. Sign in instead.',
		email_taken_google:
			'An account already exists with this address, and it signs in with Google. Use Google to sign in.',
		invalid_password: 'The password must be 8 to 128 characters long.',
		wrong_password: 'Your current password is wrong.',
		too_many_attempts: 'Too many sign-in attempts. Try again in a quarter of an hour.',
		too_many_sign_ups: 'Too many accounts were created from this connection. Try again in an hour.',
		speech_quota_reached:
			'You have made a lot of read-aloud attempts in the last 24 hours. Try again later.',
		unknown_word: 'This word is not part of the course.',
		payload_too_large: 'The recording is too long.',
		unauthenticated: 'Your session has expired. Sign in again.',
		invalid_input: 'Check the e-mail address and the password.',
		invalid_list_name: 'A list name must be 1 to 40 characters long.',
		list_limit_reached: 'You already have 20 lists. Delete one to create another.',
		word_already_in_list: 'This word is already in this list.',
		list_full: 'This list is full: it cannot hold more than 200 words.',
		not_found: 'This list does not exist, or no longer does. Reload the page.',
		network: 'Cyrilingo cannot be reached. Check your connection and try again.',
		unknown: 'Something went wrong. Try again in a moment.'
	},
	about: {
		title: 'About',
		paragraphs: [
			'Cyrilingo teaches you to read the Bulgarian Cyrillic alphabet: signs, menus, town names… even without understanding the language.',
			'Everything works offline once the app is open. Without an account, your progress stays in your browser. The only cookie is your session’s, if you sign in, and there is no tracking.',
			'Reading aloud: when you read a word into the microphone, the recording of your voice is sent to Microsoft Azure, which transcribes it. Neither Cyrilingo nor Azure keeps it, and nothing else is sent: neither the expected word nor your e-mail address.'
		],
		version: (version: string) => `Version ${version}`,
		back: 'Back to the settings'
	}
};
