import Ajv from 'ajv';
import { User } from '../src/domain/entities/user.entity';
import { Order } from '../src/domain/entities/order.entity';

// Import the schemas from the published artifact.
// The `* as` syntax is used because JSON files don't have a default export.
import * as UserSchema from '@haroon-rasheed-butt/proto-definitions-ts/User.json';
import * as OrderSchema from '@haroon-rasheed-butt/proto-definitions-ts/Order.json';

/**
 * A map to convert JSON schema types to the result of JavaScript's `typeof` operator.
 */
const typeMap = {
  string: 'string',
  number: 'number',
  integer: 'number', // Protobuf's int32, int64, etc., are all numbers in JS.
  boolean: 'boolean',
  object: 'object',
};

/**
 * This is the core of the schema drift test.
 * It validates that a given TypeScript class has a structure that
 * perfectly matches its corresponding JSON schema.
 *
 * @param entityName The display name of the entity (e.g., 'User').
 * @param entityClass The TypeScript class of the entity.
 * @param schema The imported JSON schema for the entity.
 */
function validateEntityAgainstSchema(
  entityName: string,
  entityClass: new () => any,
  schema: any,
) {
  const entityInstance = new entityClass();
  const entityKeys = Object.keys(entityInstance);
  const schemaKeys = Object.keys(schema.properties);

  const errors: string[] = [];

  // 1. Check for fields required by the schema but missing in the entity.
  for (const key of schemaKeys) {
    if (!entityKeys.includes(key)) {
      errors.push(`Missing field: '${key}' is defined in the schema but not in the '${entityName}' entity.`);
    }
  }

  // 2. Check for fields present in the entity but not defined in the schema.
  for (const key of entityKeys) {
    if (!schemaKeys.includes(key)) {
      errors.push(`Extra field: '${key}' exists in the '${entityName}' entity but not in the schema.`);
    }
  }

  // 3. Check for type mismatches on fields that exist in both.
  for (const key of schemaKeys) {
    if (entityKeys.includes(key)) {
      const schemaProp = schema.properties[key];
      const schemaType = schemaProp.type;
      const entityType = typeof entityInstance[key];

      // Handle enums, which are strings in the schema but can be objects in TS.
      if (schemaProp.enum) {
        if (entityType !== 'string') {
          errors.push(
            `Type mismatch on enum field '${key}': Schema expects a string, but entity has type '${entityType}'.`,
          );
        }
        continue;
      }

      // Handle nested objects (messages)
      if (schemaType === 'object' && schemaProp.properties) {
        if (entityType !== 'object') {
          errors.push(
            `Type mismatch on nested object '${key}': Schema expects an object, but entity has type '${entityType}'.`,
          );
        }
        continue;
      }

      // Handle primitive types
      const expectedJsType = typeMap[schemaType];
      if (expectedJsType && entityType !== expectedJsType) {
        errors.push(
          `Type mismatch on field '${key}': Schema expects type '${schemaType}' (JS type '${expectedJsType}'), but entity has type '${entityType}'.`,
        );
      }
    }
  }

  return errors;
}

describe('Schema Drift Validation', () => {
  // To test a new entity, simply add it to this array.
  const entitiesToTest = [
    { name: 'User', entityClass: User, schema: UserSchema },
    { name: 'Order', entityClass: Order, schema: OrderSchema },
  ];

  it.each(entitiesToTest)(
    'should ensure the $name entity matches its JSON schema',
    ({ name, entityClass, schema }) => {
      // First, use AJV for a quick, high-level validation of the schema itself.
      const ajv = new Ajv();
      const validate = ajv.compile(schema);
      expect(validate).toBeDefined();

      // Now, run our detailed, property-by-property validation.
      const validationErrors = validateEntityAgainstSchema(name, entityClass, schema);

      // If there are errors, fail the test with a formatted, readable message.
      expect(validationErrors).toEqual([]);
    },
  );
});