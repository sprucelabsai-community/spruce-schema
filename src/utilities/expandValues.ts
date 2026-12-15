import SpruceError from '../errors/SpruceError'

const UNSAFE_KEY_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype'])

export default function expandValues(
    values: Record<string, any> = {}
): Record<string, any> {
    const result: Record<string, any> = {}

    for (const key in values) {
        const value = values[key]
        const keys = key.split('.')

        assertKeyIsSafe(key, keys)

        let current = result

        for (let i = 0; i < keys.length; i++) {
            const k = keys[i]

            if (i === keys.length - 1) {
                current[k] = value
            } else {
                if (
                    !Object.prototype.hasOwnProperty.call(current, k) ||
                    typeof current[k] !== 'object' ||
                    current[k] === null
                ) {
                    current[k] = {}
                }
                current = current[k]
            }
        }
    }

    return result
}

function assertKeyIsSafe(key: string, segments: string[]) {
    const unsafe = segments.find((s) => UNSAFE_KEY_SEGMENTS.has(s))
    if (unsafe) {
        throw new SpruceError({
            code: 'INVALID_PARAMETERS',
            parameters: [key],
            friendlyMessage: `The key '${key}' contains '${unsafe}', which could modify Object.prototype and is not allowed.`,
        })
    }
}
