import { test, assert, errorAssert } from '@sprucelabs/test-utils'
import AbstractSchemaTest from '../../AbstractSchemaTest'
import buildSchema from '../../utilities/buildSchema'
import expandValues from '../../utilities/expandValues'
import normalizeSchemaValues from '../../utilities/normalizeSchemaValues'

export default class ExpandingValuesRejectsPrototypeKeysTest extends AbstractSchemaTest {
    @test('rejects __proto__.polluted', '__proto__.polluted', '__proto__')
    @test(
        'rejects constructor.prototype.polluted',
        'constructor.prototype.polluted',
        'constructor'
    )
    @test('rejects nested a.__proto__.b', 'a.__proto__.b', '__proto__')
    @test('rejects prototype.polluted', 'prototype.polluted', 'prototype')
    @test('rejects bare __proto__', '__proto__', '__proto__')
    protected static throwsOnUnsafeKeyAndDoesNotPollute(
        key: string,
        unsafeSegment: string
    ) {
        const err = assert.doesThrow(() => expandValues({ [key]: 'yes' }))

        errorAssert.assertError(err, 'INVALID_PARAMETERS', {
            parameters: [key],
        })
        assert.doesInclude(err.message, unsafeSegment)
        this.assertObjectPrototypeIsClean()
    }

    @test()
    protected static normalizeSchemaValuesRejectsUnsafeKeys() {
        const err = assert.doesThrow(() =>
            normalizeSchemaValues(personSchema, {
                firstName: 'bob',
                '__proto__.polluted': 'yes',
            } as any)
        )

        errorAssert.assertError(err, 'INVALID_PARAMETERS', {
            parameters: ['__proto__.polluted'],
        })
        this.assertObjectPrototypeIsClean()
    }

    @test()
    protected static stillExpandsOrdinaryDottedKeys() {
        const expanded = expandValues({
            'source.organizationId': 'org',
            'source.locationId': 'loc',
            'toString.nested': 'ok',
        })

        assert.isEqualDeep(expanded, {
            source: { organizationId: 'org', locationId: 'loc' },
            toString: { nested: 'ok' },
        })
    }

    @test()
    protected static doesNotWalkIntoInheritedProperties() {
        const expanded = expandValues({ 'hasOwnProperty.x': 1 })
        assert.isEqualDeep(expanded, { hasOwnProperty: { x: 1 } })
        this.assertObjectPrototypeIsClean()
    }

    private static assertObjectPrototypeIsClean() {
        //@ts-ignore
        assert.isUndefined(({} as any).polluted)
        assert.isFalse('polluted' in {})
    }
}

const personSchema = buildSchema({
    id: 'expandValuesTestPerson',
    name: 'Expand values test person',
    fields: {
        firstName: {
            type: 'text',
            isRequired: true,
        },
    },
})
