/**
 * ============================================================================
 * BLANKET RUN - Application Data Store & Initial Configuration
 * ----------------------------------------------------------------------------
 * Starts with a clean, empty operational state while preserving essential
 * administrator authentication configuration.
 * ============================================================================
 */

window.BlanketRunMockData = {
  STORAGE_KEY: 'blanket_run_platform_v3',
  VERSION: '3.0.0',

  getSeedData() {
    return {
      campaigns: [],
      centres: [],
      shelters: [],
      users: [
        {
          id: 'USR-ADMIN',
          name: 'System Administrator',
          email: 'admin@blanketrun.org',
          password: 'password123',
          role: 'admin',
          roleLabel: 'Admin',
          city: '',
          phone: '',
          status: 'Active'
        }
      ],
      donations: [],
      requests: [],
      allocations: [],
      deliveries: [],
      inventoryLogs: [],
      activityLogs: []
    };
  }
};
