/**
 * ============================================================================
 * BLANKET RUN - Application Data Store & Seed Structure
 * ----------------------------------------------------------------------------
 * Structured for AWS Amplify static hosting and future AWS Lambda + DynamoDB
 * backend integration via clean DataStore methods.
 * ============================================================================
 */

window.BlanketRunMockData = {
  STORAGE_KEY: 'blanket_run_platform_v2',
  VERSION: '2.0.0',

  getSeedData() {
    return {
      campaigns: [
        {
          id: 'CMP-WC-2026',
          name: 'Winter Care 2026',
          description: 'Seasonal warmth drive supplying thermal blankets and winter jackets to partner shelters.',
          targetBlankets: 2500,
          collectedBlankets: 0,
          distributedBlankets: 0,
          startDate: '2026-11-01',
          endDate: '2027-02-28',
          status: 'Active',
          region: 'Regional Network'
        }
      ],

      centres: [
        {
          id: 'CTR-NORTH',
          name: 'North Hub Collection Centre',
          city: 'North District',
          address: '100 Central Avenue, North District',
          phone: '+91 90000 10001',
          hours: '09:00 AM - 07:00 PM',
          managerId: 'USR-CTR-NORTH',
          managerName: 'Meena Sundaram',
          capacity: 1000,
          availableStock: 0,
          availableBlankets: 0,
          availableJackets: 0,
          reservedStock: 0,
          status: 'Active'
        },
        {
          id: 'CTR-SOUTH',
          name: 'South Hub Collection Centre',
          city: 'South District',
          address: '240 Park Link Road, South District',
          phone: '+91 90000 10002',
          hours: '09:00 AM - 07:00 PM',
          managerId: 'USR-CTR-SOUTH',
          managerName: 'Senthil Nathan',
          capacity: 1200,
          availableStock: 0,
          availableBlankets: 0,
          availableJackets: 0,
          reservedStock: 0,
          status: 'Active'
        }
      ],

      shelters: [
        {
          id: 'SHL-HOPE',
          name: 'Hope Shelter',
          city: 'North District',
          address: '14 Community Cross Street, North District',
          coordinatorId: 'USR-SHL-HOPE',
          coordinatorName: 'Lakshmi Narayanan',
          capacity: 120,
          occupancy: 0,
          phone: '+91 90000 20001',
          status: 'Active'
        }
      ],

      users: [
        {
          id: 'USR-ADMIN',
          name: 'Priya Nair',
          email: 'admin@blanketrun.org',
          password: 'password123',
          role: 'admin',
          roleLabel: 'Admin',
          city: 'Central Office',
          phone: '+91 90000 00001',
          status: 'Active'
        },
        {
          id: 'USR-DON-01',
          name: 'Arun Kumar',
          email: 'donor@blanketrun.org',
          password: 'password123',
          role: 'donor',
          roleLabel: 'Donor',
          city: 'North District',
          phone: '+91 90000 00002',
          status: 'Active'
        },
        {
          id: 'USR-CTR-NORTH',
          name: 'Meena Sundaram',
          email: 'north.centre@blanketrun.org',
          password: 'password123',
          role: 'centre',
          roleLabel: 'Collection Centre Manager',
          city: 'North District',
          centreId: 'CTR-NORTH',
          phone: '+91 90000 10001',
          status: 'Active'
        },
        {
          id: 'USR-CTR-SOUTH',
          name: 'Senthil Nathan',
          email: 'south.centre@blanketrun.org',
          password: 'password123',
          role: 'centre',
          roleLabel: 'Collection Centre Manager',
          city: 'South District',
          centreId: 'CTR-SOUTH',
          phone: '+91 90000 10002',
          status: 'Active'
        },
        {
          id: 'USR-SHL-HOPE',
          name: 'Lakshmi Narayanan',
          email: 'shelter@blanketrun.org',
          password: 'password123',
          role: 'shelter',
          roleLabel: 'Shelter Coordinator',
          city: 'North District',
          shelterId: 'SHL-HOPE',
          phone: '+91 90000 20001',
          status: 'Active'
        },
        {
          id: 'USR-VOL-01',
          name: 'Karthik Raj',
          email: 'volunteer@blanketrun.org',
          password: 'password123',
          role: 'volunteer',
          roleLabel: 'Volunteer',
          city: 'North District',
          vehicle: 'Standard Delivery Van',
          phone: '+91 90000 30001',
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
