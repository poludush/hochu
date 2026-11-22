/**
 * Флаг демо-входа.
 *
 * Отдельный модуль без единой строки UI: в production-сборке значение `false`,
 * поэтому вся демо-авторизация выпадает из бандла.
 */
export const AUTH_ENABLED = import.meta.env.DEV
