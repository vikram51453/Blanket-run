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
      centres: [
        {
          id: 'CTR-CENTRAL',
          name: 'Central Warmth Hub',
          address: '12 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560001',
          contactPhone: '9876543212',
          capacity: 1000,
          availableStock: 0,
          managerId: 'USR-CENTRE',
          managerName: 'Centre Manager Demo',
          status: 'Active'
        }
      ],
      shelters: [
        {
          id: 'SHL-HOPE',
          name: 'Hope Night Shelter',
          type: 'Night Shelter',
          address: '45 Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560038',
          contactPhone: '9876543213',
          capacity: 120,
          coordinatorId: 'USR-SHELTER',
          coordinatorName: 'Shelter Coordinator Demo',
          status: 'Active'
        }
      ],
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
        },
        {
          id: 'USR-DONOR',
          name: 'Donor Demo',
          email: 'donor@blanketrun.org',
          password: 'password123',
          role: 'donor',
          roleLabel: 'Donor',
          city: 'Bengaluru',
          phone: '9876543210',
          status: 'Active'
        },
        {
          id: 'USR-VOLUNTEER',
          name: 'Volunteer Demo',
          email: 'volunteer@blanketrun.org',
          password: 'password123',
          role: 'volunteer',
          roleLabel: 'Volunteer',
          city: 'Bengaluru',
          phone: '9876543211',
          vehicle: 'Van',
          status: 'Active'
        },
        {
          id: 'USR-CENTRE',
          name: 'Centre Manager Demo',
          email: 'centre@blanketrun.org',
          password: 'password123',
          role: 'centre',
          roleLabel: 'Collection Centre Manager',
          city: 'Bengaluru',
          phone: '9876543212',
          centreId: 'CTR-CENTRAL',
          status: 'Active'
        },
        {
          id: 'USR-SHELTER',
          name: 'Shelter Coordinator Demo',
          email: 'shelter@blanketrun.org',
          password: 'password123',
          role: 'shelter',
          roleLabel: 'Shelter Coordinator',
          city: 'Bengaluru',
          phone: '9876543213',
          shelterId: 'SHL-HOPE',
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
