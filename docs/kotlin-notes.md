# Kotlin notes

Kotlin features used in this project, with the closest thing in TypeScript.

## Values and functions

| Kotlin | What it does | Where to see it | TypeScript |
|---|---|---|---|
| `val` / `var` | A value that cannot change / can change | everywhere | `const` / `let` |
| `lateinit var` | Gets its value later, before it is first used | `ApiTest` | `field!: Type` |
| `fun a() = b` | A function that returns one expression | `StatusController` | `const a = () => b` |
| `name = "x"` in a call | Names the argument, so the order does not matter | `LandlordAccountController` | passing an object |
| `subject: String = "x"` | A default value for a parameter | `FakeIdentityProvider` | the same |
| `"$issuer/keys"` | Puts a value inside text | `FakeIdentityProvider` | `` `${issuer}/keys` `` |
| `{ it.id }` | A small function. `it` is its only parameter | `LandlordAccounts` | `(x) => x.id` |
| `OpenApiCustomizer { api -> … }` | Makes an object from an interface that has only one function | `ApiDefinitionConfig` | passing a function |
| `a to b` | A pair, mostly used to build maps | `SecurityConfig` | `[a, b]` |
| `(name, value) ->` | Takes a pair apart | `FakeIdentityProvider` | `([name, value]) =>` |
| `0..10` | Every number from 0 to 10. `x in 0..10` checks if `x` is one of them | `SettingsRentFees` | `x >= 0 && x <= 10` |
| `0..10 step 2` | The same range, but only every second number | `HomeSearch` | a `for` loop with `i += 2` |
| `fun <T> orBroken(read: () -> T)` | Takes a small function and returns whatever it returns | `PhotoProcessor` | `function f<T>(read: () => T)` |
| `list.associateWith { … }` | Makes a map: each item, with the value made from it | `PhotoProcessor` | `Object.fromEntries(list.map(…))` |
| `list.partition { … }` | Splits a list in two: items that match the rule, and the rest | `HomeSearch` | two calls of `list.filter(…)` |
| `change: Home.() -> Unit` | Takes a block that works directly on a `Home`, so it can say `title = "x"` | `HomeControllerTest` | `(home) => { home.title = "x" }` |
| `e::addSuppressed` | Passes an existing function instead of writing a new one | `Photos` | `(x) => e.addSuppressed(x)` |
| `vararg params: T` | Takes any number of values | `PlaceControllerTest` | `...params: T[]` |

## Empty values

Kotlin will not compile code that might use an empty value by accident.

| Kotlin | What it does | Where to see it | TypeScript |
|---|---|---|---|
| `String?` | Text that may be `null`. Plain `String` never is | `UserInfoClient` | `string \| null` |
| `a ?: b` | Uses `b` when `a` is `null`. `b` can also be a `throw` | `UserAccounts` | `a ?? b` |
| `a?.email` | Reads `email`, or gives `null` when `a` is `null` | `UserInfoClient` | the same |
| `a!!` | "I know this is not null." Stops with an error if wrong | `LandlordAccounts` | `a!`, but checked when it runs |
| `a.orEmpty()` | Uses an empty text or list when `a` is `null` | `Places` | `a ?? ""` |
| `a?.takeIf { … }` | Keeps `a` only if the rule is true, otherwise gives `null` | `Position` | `a && rule(a) ? a : null` |
| `a?.let { … }` | Runs the block only when `a` is not `null` | `StorageConfig` | `if (a) { … }` |
| `listOfNotNull(a, b)` | Makes a list and leaves out what is `null` | `HomeSearch` | `[a, b].filter((x) => x !== null)` |
| `checkNotNull(a) { "…" }` | Like `!!`, with a message | `UserInfoClient` | an `if` that throws |

## Classes

| Kotlin | What it does | Where to see it | TypeScript |
|---|---|---|---|
| `class A(private val b: B)` | The brackets are the constructor. Spring passes `b` in | `MeController` | `constructor(private b: B)` |
| `class A : B()` | `A` extends `B` | `AccessRulesTest` | `extends` |
| `data class` | Holds data. Equality and printing are built in | `CurrentUser` | a type with only fields |
| `enum class` | A fixed list of choices | `LandlordTypes` | a union such as `"OWNER" \| "MEMBER"` |
| `enum class A(val b: B)` | Choices that each carry their own values | `ListingStatus` | an object with one entry for each choice |
| `init { }` | Runs when the object is created | `LandlordAccess` | the constructor body |
| `companion object` | Things that belong to the class itself | `UserInfoClient` | `static` |
| `const val` | A fixed value known before the program runs | `Places` | `const` at the top of a file |
| `fun Record.toMembership()` | Adds a function to a class we did not write | `LandlordAccounts` | a helper `toMembership(record)` |
| `Schema<*>` | A `Schema` of any type | `ApiDefinitionConfig` | `Schema<unknown>` |

## Choosing and handling errors

| Kotlin | What it does | Where to see it | TypeScript |
|---|---|---|---|
| `when { … }` | Picks the first rule that matches and returns its value | `TokenRulesValidator` | `if / else if / else` |
| `if (a) b else c` | `if` returns a value | `ApiDefinitionTest` | `a ? b : c` |
| `x in list`, `x !in list` | Is it in the list or not | `TokenRulesValidator` | `list.includes(x)` |
| `require(a) { "…" }` | Refuses a wrong value with a message | `SettingsRentFees` | an `if` that throws |
| `= try { … } catch …` | `try` returns a value too | `UserInfoClient` | not available |
| `catch (_: Problem)` | Catches an error without using it | `S3FileStorage` | `catch { }` |
| `runCatching { … }` | Keeps the result or the error, so the program goes on | `PhotoOrientation` | `try / catch` that returns both |
| `.ifEmpty { }` | Does something else when a list is empty | `Places` | `list.length ? list : …` |
| `.use { }` | Closes something afterwards, even after an error | `FakeIdentityProvider` | `try / finally` |
| `.also { }` | Does something extra with an object, then returns it | `TestPhotos` | not available |
| `.apply { }` | Sets things up on an object, then returns it | `UserInfoClient` | not available |
