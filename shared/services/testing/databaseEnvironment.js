const { TestEnvironment } = require('jest-environment-node');

/**
For tests that open the real database. It loads its engine with imports that
Jest can't follow inside a test, so it is loaded out here.
*/
module.exports = class DatabaseEnvironment extends TestEnvironment {
  async setup() {
    await super.setup();
    const { PGlite } = await import('@electric-sql/pglite');
    this.global.openEngine = () => PGlite.create();
  }
};
