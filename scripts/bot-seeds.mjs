// Zufallswerte der Bot-Messungen (scripts/bot-routes.mjs). versatz (Task 141) waehlt einen anderen Startwertsatz, 0 = wie bisher.
export const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const botSeed = (i, offset, versatz = 0) => i * 18 + 5 + offset + versatz;
