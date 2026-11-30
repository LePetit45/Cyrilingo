// English learning content: section intros, letter discovery cards, word translations. American
// spelling. Learner-facing text is allowed in English here only (see AGENTS.md). Cyrillic words
// quoted on a card only use letters known by the lesson that introduces the letter (spec §4.2).
// The phonetic transliteration is the official one, already English-based (SPEC.md ›
// Transliteration), except Ъ, written « ă » as in the scholarly transliteration so that it is
// never mistaken for А among the choices of a question.
import type { LearningContent } from './index.js';

export const en: LearningContent = {
	sections: {
		allies: {
			title: 'The allies',
			intro:
				'Same shape, same sound as in English. Good news: you can already read these 6 letters!'
		},
		falseFriends: {
			title: 'The false friends',
			intro:
				'They look like our letters, but they don’t read the same. This is the real trap: you’ll have to unlearn!'
		},
		greekCousins: {
			title: 'The Greek cousins',
			intro: 'New to you, but often inherited from the Greek alphabet: they’re quick to guess.'
		},
		newcomers: {
			title: 'The newcomers',
			intro:
				'Sounds that English spells differently, or doesn’t have at all. This is the heart of the effort… and the home stretch!'
		}
	},
	letters: {
		А: {
			phonetic: 'a',
			sound: '“a” as in “father”.',
			note: 'When unstressed, а sounds closer to the “a” in “about”.'
		},
		Б: {
			phonetic: 'b',
			sound: '“b” as in “baby”.'
		},
		В: {
			phonetic: 'v',
			sound: '“v” as in “velvet”.'
		},
		Г: {
			phonetic: 'g',
			sound: 'Always hard, as in “get” and “give”, even before е and и.'
		},
		Д: {
			phonetic: 'd',
			sound: '“d” as in “dog”.'
		},
		Е: {
			phonetic: 'e',
			sound: '“e” as in “bed”, never silent.'
		},
		Ж: {
			phonetic: 'zh',
			sound: 'Like the “s” in “measure” or “pleasure”.'
		},
		З: {
			phonetic: 'z',
			sound: '“z” as in “zoo”.'
		},
		И: {
			phonetic: 'i',
			sound: 'Like the “ee” in “see”, or the “i” in “pizza”.'
		},
		Й: {
			phonetic: 'y',
			sound: '“y” as in “yes”, or at the end of “boy”.'
		},
		К: {
			phonetic: 'k',
			sound: '“k” as in “kilo”.'
		},
		Л: {
			phonetic: 'l',
			sound: '“l” as in “lemon”.'
		},
		М: {
			phonetic: 'm',
			sound: '“m” as in “mom”.'
		},
		Н: {
			phonetic: 'n',
			sound: '“n” as in “nose”.'
		},
		О: {
			phonetic: 'o',
			sound: '“o” as in “sport”.',
			note: 'When unstressed, о sometimes sounds closer to “oo”.'
		},
		П: {
			phonetic: 'p',
			sound: '“p” as in “papa”.'
		},
		Р: {
			phonetic: 'r',
			sound: 'A rolled “r”, as in Spanish or Italian.'
		},
		С: {
			phonetic: 's',
			sound: '“s” as in “sun”, never “k” nor “z”.'
		},
		Т: {
			phonetic: 't',
			sound: '“t” as in “top”.'
		},
		У: {
			phonetic: 'u',
			sound: 'Like the “oo” in “moon”.'
		},
		Ф: {
			phonetic: 'f',
			sound: '“f” as in “fun”.'
		},
		Х: {
			phonetic: 'h',
			sound:
				'An “h” breathed from the back of the throat, like the “ch” in Scottish “loch” or German “Bach”.',
			note: 'It is sometimes spelled “kh”, closer to its sound.'
		},
		Ц: {
			phonetic: 'ts',
			sound: '“ts” as in “cats” or “tsar”.'
		},
		Ч: {
			phonetic: 'ch',
			sound: '“ch” as in “church”.'
		},
		Ш: {
			phonetic: 'sh',
			sound: '“sh” as in “ship”.'
		},
		Щ: {
			phonetic: 'sht',
			sound: '“sh” followed by “t”, as at the end of “pushed”.',
			note: 'In Russian, this letter reads “shch”. In Bulgarian, it really is “sht”.'
		},
		Ъ: {
			phonetic: 'ă',
			sound: 'A short, muffled vowel, like the “a” in “about” or the “u” in “but”.',
			note: 'Very common in Bulgarian. On signs, it is written “a”.'
		},
		Ь: {
			phonetic: 'yo',
			sound: '“yo” as in “yoga”. Ь only appears before о.',
			note: 'ьо and йо both read “yo”: ьо is written after a consonant, йо anywhere else.'
		},
		Ю: {
			phonetic: 'yu',
			sound: '“yu” as in “you”.',
			note: 'After a consonant, it softens that consonant slightly.'
		},
		Я: {
			phonetic: 'ya',
			sound: '“ya” as in “yard”.',
			note: 'After a consonant, it softens that consonant slightly.'
		}
	},
	words: {
		мама: 'mom',
		тата: 'dad',
		там: 'there',
		мат: 'checkmate',
		котка: 'cat',
		кмет: 'mayor',
		като: 'like, as',
		ето: 'here is',
		тема: 'topic, theme',
		атом: 'atom',
		ток: 'current (electric)',
		око: 'eye',
		така: 'like this, so',
		комета: 'comet',
		мак: 'poppy',
		мек: 'soft',
		кака: 'big sister',
		мокет: 'wall-to-wall carpet',
		макет: 'scale model',
		атака: 'attack',
		мома: 'maiden',
		такт: 'beat (music), tact',
		ресторант: 'restaurant',
		сестра: 'sister',
		нос: 'nose',
		сок: 'juice',
		маса: 'table',
		сто: 'hundred',
		море: 'sea',
		метро: 'subway, metro',
		карта: 'map, card',
		ракета: 'rocket',
		кон: 'horse',
		не: 'no',
		роман: 'novel',
		река: 'river',
		нота: 'note (music)',
		стена: 'wall',
		торта: 'cake',
		текст: 'text',
		страна: 'country',
		марка: 'stamp, brand',
		антена: 'antenna',
		сметка: 'check (at a restaurant)',
		мост: 'bridge',
		оса: 'wasp',
		камера: 'camera',
		маска: 'mask',
		аромат: 'aroma',
		номер: 'number',
		океан: 'ocean',
		Москва: 'Moscow',
		Варна: 'Varna',
		тук: 'here',
		хор: 'choir',
		хаос: 'chaos',
		ехо: 'echo',
		утро: 'morning',
		уста: 'mouth',
		вкус: 'taste',
		ум: 'mind, intelligence',
		муха: 'fly (insect)',
		ухо: 'ear',
		вкусно: 'delicious',
		трева: 'grass',
		врата: 'door',
		нов: 'new',
		хумор: 'humor',
		урок: 'lesson',
		страх: 'fear',
		автор: 'author',
		курс: 'course',
		космонавт: 'cosmonaut',
		Хавана: 'Havana',
		кино: 'movie theater',
		вода: 'water',
		хотел: 'hotel',
		да: 'yes',
		лимон: 'lemon',
		вино: 'wine',
		сирене: 'white cheese',
		такси: 'taxi',
		турист: 'tourist',
		Лондон: 'London',
		лекар: 'doctor (physician)',
		Атина: 'Athens',
		салата: 'salad',
		ден: 'day',
		име: 'first name, name',
		Рим: 'Rome',
		Виена: 'Vienna',
		дом: 'home',
		лед: 'ice',
		лодка: 'boat',
		сол: 'salt',
		мед: 'honey',
		дете: 'child',
		Дунав: 'Danube',
		молив: 'pencil',
		адрес: 'address',
		доктор: 'doctor',
		Мадрид: 'Madrid',
		три: 'three',
		студент: 'student',
		университет: 'university',
		домат: 'tomato',
		сладолед: 'ice cream',
		самолет: 'airplane',
		стадион: 'stadium',
		вторник: 'Tuesday',
		паспорт: 'passport',
		бира: 'beer',
		банка: 'bank',
		баба: 'grandmother',
		парк: 'park',
		зима: 'winter',
		роза: 'rose',
		супа: 'soup',
		пари: 'money',
		Пловдив: 'Plovdiv',
		банан: 'banana',
		автобус: 'bus',
		риба: 'fish',
		добре: 'well, fine',
		аз: 'I, me',
		пет: 'five',
		бебе: 'baby',
		брат: 'brother',
		пиано: 'piano',
		пазар: 'market',
		звезда: 'star',
		плод: 'fruit',
		небе: 'sky',
		писмо: 'letter (mail)',
		Берлин: 'Berlin',
		зоопарк: 'zoo',
		закуска: 'breakfast',
		бутилка: 'bottle',
		музика: 'music',
		азбука: 'alphabet',
		буква: 'letter (of the alphabet)',
		билет: 'ticket',
		пилот: 'pilot',
		понеделник: 'Monday',
		Бургас: 'Burgas',
		много: 'a lot, many',
		град: 'city, town',
		гара: 'train station',
		трамвай: 'streetcar, tram',
		кафе: 'coffee',
		фото: 'photo',
		телефон: 'telephone',
		той: 'he, him',
		футбол: 'soccer',
		гора: 'forest',
		здравей: 'hello, hi',
		книга: 'book',
		филм: 'movie, film',
		музей: 'museum',
		герой: 'hero',
		игра: 'game',
		гост: 'guest',
		фабрика: 'factory',
		форма: 'shape, form',
		фирма: 'company',
		фестивал: 'festival',
		февруари: 'February',
		край: 'end, edge',
		май: 'May',
		йога: 'yoga',
		кафене: 'café (the place)',
		магазин: 'store',
		богат: 'rich',
		фонтан: 'fountain',
		грозде: 'grapes',
		Китай: 'China',
		България: 'Bulgaria',
		чай: 'tea',
		път: 'road, way',
		театър: 'theater',
		час: 'hour',
		хляб: 'bread',
		мляко: 'milk',
		София: 'Sofia',
		ябълка: 'apple',
		човек: 'human being, person',
		къде: 'where',
		куче: 'dog',
		благодаря: 'thank you',
		моля: 'please',
		вяра: 'faith',
		сън: 'sleep, dream',
		лято: 'summer',
		чадър: 'umbrella',
		чанта: 'bag',
		ръка: 'hand, arm',
		огън: 'fire',
		момче: 'boy',
		момиче: 'girl',
		учител: 'teacher',
		Италия: 'Italy',
		ягода: 'strawberry',
		мечка: 'bear',
		вечер: 'evening',
		събота: 'Saturday',
		петък: 'Friday',
		червен: 'red',
		чорба: 'traditional soup',
		шоколад: 'chocolate',
		жена: 'woman',
		плаж: 'beach',
		жираф: 'giraffe',
		чаша: 'glass, cup',
		шапка: 'hat',
		още: 'more, still',
		къща: 'house',
		мъж: 'man, husband',
		Париж: 'Paris',
		щастие: 'happiness',
		нощ: 'night',
		душ: 'shower',
		нож: 'knife',
		жълт: 'yellow',
		живот: 'life',
		жаба: 'frog',
		журналист: 'journalist',
		гараж: 'garage',
		пижама: 'pajamas',
		шал: 'scarf',
		шест: 'six',
		машина: 'machine',
		училище: 'school',
		поща: 'post office, mail',
		щъркел: 'stork',
		Будапеща: 'Budapest',
		шах: 'chess',
		дъжд: 'rain',
		круша: 'pear',
		вишна: 'sour cherry',
		пица: 'pizza',
		меню: 'menu',
		шофьор: 'driver',
		цирк: 'circus',
		цена: 'price',
		център: 'center',
		юли: 'July',
		цвете: 'flower',
		улица: 'street',
		любов: 'love',
		ключ: 'key',
		компютър: 'computer',
		бульон: 'broth',
		сърце: 'heart',
		яйце: 'egg',
		Франция: 'France',
		Гърция: 'Greece',
		полиция: 'police',
		станция: 'station',
		лъжица: 'spoon',
		седмица: 'week',
		юг: 'south',
		юни: 'June',
		бюро: 'desk, office',
		плюс: 'plus',
		костюм: 'suit, costume',
		парфюм: 'perfume',
		медальон: 'medallion',
		синьо: 'blue',
		фризьор: 'hairdresser',
		актьор: 'actor',
		ликьор: 'liqueur'
	}
};
