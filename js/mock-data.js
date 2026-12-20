/**
 * ============================================================================
 * BLANKET RUN - Demonstration Seed Data & LocalStorage Adapter
 * ----------------------------------------------------------------------------
 * NOTE: FRONTEND PROTOTYPE ONLY.
 * All records below are clearly labelled demonstration data stored in
 * browser localStorage. Future AWS Lambda + DynamoDB integration can replace
 * the DataAdapter methods without changing dashboard UI code.
 * ============================================================================
 */

window.BlanketRunMockData = {
  STORAGE_KEY: 'blanket_run_demo_db_v1',
  VERSION: '1.0.0-demo',

  getSeedData() {
    return {
      isDemoData: true,
      campaigns: [
        {
          id: 'CMP-2026-WC',
          name: 'Winter Care 2026',
          description: 'Annual winter warmth drive supplying thermal and woollen blankets to shelters across Tamil Nadu.',
          targetBlankets: 2500,
          collectedBlankets: 1420,
          distributedBlankets: 980,
          startDate: '2026-11-01',
          endDate: '2027-02-28',
          status: 'Active',
          region: 'Salem, Erode & Coimbatore'
        },
        {
          id: 'CMP-2026-NR',
          name: 'Night Shelter Rapid Aid',
          description: 'Emergency blanket reserves for urban night shelters and railway transit camps.',
          targetBlankets: 800,
          collectedBlankets: 540,
          distributedBlankets: 410,
          startDate: '2026-12-01',
          endDate: '2027-01-31',
          status: 'Active',
          region: 'Coimbatore & Erode'
        }
      ],

      centres: [
        {
          id: 'CTR-SLM',
          name: 'Salem Collection Centre',
          city: 'Salem',
          address: '42 Fairlands Main Road, Salem, TN 636016',
          phone: '+91 427 244 8810',
          hours: '09:00 AM - 07:00 PM',
          managerId: 'USR-CTR-SLM',
          managerName: 'Meena Sundaram',
          capacity: 1000,
          availableStock: 185,
          allocatedStock: 45,
          status: 'Operational'
        },
        {
          id: 'CTR-ERD',
          name: 'Erode Collection Centre',
          city: 'Erode',
          address: '18 Perundurai Road, Near Bus Stand, Erode, TN 638011',
          phone: '+91 424 226 4412',
          hours: '09:00 AM - 07:00 PM',
          managerId: 'USR-CTR-ERD',
          managerName: 'Senthil Nathan',
          capacity: 1200,
          availableStock: 260,
          allocatedStock: 80,
          status: 'Operational'
        },
        {
          id: 'CTR-CBE',
          name: 'Coimbatore Collection Centre',
          city: 'Coimbatore',
          address: '105 Avinashi Road, Peelamedu, Coimbatore, TN 641004',
          phone: '+91 422 257 9033',
          hours: '08:30 AM - 08:00 PM',
          managerId: 'USR-CTR-CBE',
          managerName: 'Divya Krishnan',
          capacity: 1500,
          availableStock: 340,
          allocatedStock: 60,
          status: 'Operational'
        }
      ],

      shelters: [
        {
          id: 'SHL-HOPE',
          name: 'Hope Shelter',
          city: 'Salem',
          address: '14 Hasthampatti Cross Street, Salem, TN 636007',
          coordinatorId: 'USR-SHL-HOPE',
          coordinatorName: 'Lakshmi Narayanan',
          capacity: 120,
          occupancy: 98,
          phone: '+91 98422 11223',
          status: 'Active'
        },
        {
          id: 'SHL-KARUNA',
          name: 'Karuna Night Home',
          city: 'Erode',
          address: '77 Brough Road, Erode, TN 638001',
          coordinatorId: 'USR-SHL-KARUNA',
          coordinatorName: 'Ramesh Babu',
          capacity: 90,
          occupancy: 74,
          phone: '+91 98427 55410',
          status: 'Active'
        },
        {
          id: 'SHL-ANBU',
          name: 'Anbu Elders & Care Home',
          city: 'Coimbatore',
          address: '29RS Puram West, Coimbatore, TN 641002',
          coordinatorId: 'USR-SHL-ANBU',
          coordinatorName: 'Kavitha Devi',
          capacity: 150,
          occupancy: 132,
          phone: '+91 98940 77881',
          status: 'Active'
        }
      ],

      users: [
        {
          id: 'USR-ADMIN',
          name: 'Priya Nair',
          email: 'admin@blanketrun.demo',
          password: 'demo',
          role: 'admin',
          roleLabel: 'Admin',
          city: 'Coimbatore',
          phone: '+91 98400 10001',
          status: 'Active'
        },
        {
          id: 'USR-DON-ARUN',
          name: 'Arun Kumar',
          email: 'arun@blanketrun.demo',
          password: 'demo',
          role: 'donor',
          roleLabel: 'Donor',
          city: 'Salem',
          phone: '+91 98422 30044',
          status: 'Active'
        },
        {
          id: 'USR-CTR-SLM',
          name: 'Meena Sundaram',
          email: 'salem@blanketrun.demo',
          password: 'demo',
          role: 'centre',
          roleLabel: 'Collection Centre Manager',
          city: 'Salem',
          centreId: 'CTR-SLM',
          phone: '+91 98427 40055',
          status: 'Active'
        },
        {
          id: 'USR-SHL-HOPE',
          name: 'Lakshmi Narayanan',
          email: 'hope@blanketrun.demo',
          password: 'demo',
          role: 'shelter',
          roleLabel: 'Shelter Coordinator',
          city: 'Salem',
          shelterId: 'SHL-HOPE',
          phone: '+91 98422 11223',
          status: 'Active'
        },
        {
          id: 'USR-VOL-KARTHIK',
          name: 'Karthik Raj',
          email: 'karthik@blanketrun.demo',
          password: 'demo',
          role: 'volunteer',
          roleLabel: 'Volunteer',
          city: 'Salem',
          vehicle: 'Van - TN 30 AB 4412',
          phone: '+91 97890 88210',
          status: 'Active'
        },
        {
          id: 'USR-CTR-ERD',
          name: 'Senthil Nathan',
          email: 'erode@blanketrun.demo',
          password: 'demo',
          role: 'centre',
          roleLabel: 'Collection Centre Manager',
          city: 'Erode',
          centreId: 'CTR-ERD',
          phone: '+91 98427 61122',
          status: 'Active'
        }
      ],

      donations: [
        {
          id: 'DON-2026-001',
          donorId: 'USR-DON-ARUN',
          donorName: 'Arun Kumar',
          campaignId: 'CMP-2026-WC',
          campaignName: 'Winter Care 2026',
          itemType: 'Woollen Blankets',
          quantity: 20,
          condition: 'New',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          status: 'Verified',
          createdAt: '2026-12-15',
          verifiedAt: '2026-12-15',
          notes: '20 packed woollen blankets dropped off by Arun at Salem Centre (Demo).'
        },
        {
          id: 'DON-2026-002',
          donorId: 'USR-DON-ARUN',
          donorName: 'Arun Kumar',
          campaignId: 'CMP-2026-WC',
          campaignName: 'Winter Care 2026',
          itemType: 'Thermal Quilts',
          quantity: 12,
          condition: 'Gently Used (Clean)',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          status: 'Pending Verification',
          createdAt: '2026-12-18',
          verifiedAt: null,
          notes: 'Dry-cleaned family quilts ready for inspection.'
        },
        {
          id: 'DON-2026-003',
          donorId: 'USR-DON-ARUN',
          donorName: 'Arun Kumar',
          campaignId: 'CMP-2026-NR',
          campaignName: 'Night Shelter Rapid Aid',
          itemType: 'Fleece Blankets',
          quantity: 15,
          condition: 'New',
          centreId: 'CTR-CBE',
          centreName: 'Coimbatore Collection Centre',
          status: 'Delivered to Shelter',
          createdAt: '2026-12-06',
          verifiedAt: '2026-12-07',
          notes: 'Dispatched to Anbu Elders & Care Home.'
        },
        {
          id: 'DON-2026-004',
          donorId: 'USR-DON-PRIYA-M',
          donorName: 'Deepak Menon',
          campaignId: 'CMP-2026-WC',
          campaignName: 'Winter Care 2026',
          itemType: 'Woollen Blankets',
          quantity: 45,
          condition: 'New',
          centreId: 'CTR-ERD',
          centreName: 'Erode Collection Centre',
          status: 'Verified',
          createdAt: '2026-12-14',
          verifiedAt: '2026-12-14',
          notes: 'Corporate CSR contribution.'
        },
        {
          id: 'DON-2026-005',
          donorId: 'USR-DON-ANITHA',
          donorName: 'Anitha Rao',
          campaignId: 'CMP-2026-WC',
          campaignName: 'Winter Care 2026',
          itemType: 'Thermal Blankets',
          quantity: 18,
          condition: 'New',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          status: 'Pending Verification',
          createdAt: '2026-12-19',
          verifiedAt: null,
          notes: 'Awaiting centre intake check.'
        }
      ],

      requests: [
        {
          id: 'REQ-2026-001',
          shelterId: 'SHL-HOPE',
          shelterName: 'Hope Shelter',
          city: 'Salem',
          campaignId: 'CMP-2026-WC',
          campaignName: 'Winter Care 2026',
          quantityRequested: 60,
          quantityAllocated: 60,
          quantityReceived: 0,
          urgency: 'High',
          status: 'Allocated',
          createdAt: '2026-12-16',
          notes: 'Urgent winter requirement for 60 residents at Hope Shelter (Demo).'
        },
        {
          id: 'REQ-2026-002',
          shelterId: 'SHL-KARUNA',
          shelterName: 'Karuna Night Home',
          city: 'Erode',
          campaignId: 'CMP-2026-WC',
          campaignName: 'Winter Care 2026',
          quantityRequested: 40,
          quantityAllocated: 0,
          quantityReceived: 0,
          urgency: 'Critical',
          status: 'Pending Approval',
          createdAt: '2026-12-19',
          notes: 'Night temperature drop; need 40 thermal blankets.'
        },
        {
          id: 'REQ-2026-003',
          shelterId: 'SHL-ANBU',
          shelterName: 'Anbu Elders & Care Home',
          city: 'Coimbatore',
          campaignId: 'CMP-2026-NR',
          campaignName: 'Night Shelter Rapid Aid',
          quantityRequested: 35,
          quantityAllocated: 35,
          quantityReceived: 35,
          urgency: 'Medium',
          status: 'Fulfilled',
          createdAt: '2026-12-08',
          notes: 'Received and confirmed by coordinator.'
        }
      ],

      allocations: [
        {
          id: 'ALLOC-2026-001',
          requestId: 'REQ-2026-001',
          shelterId: 'SHL-HOPE',
          shelterName: 'Hope Shelter',
          centreId: 'CTR-ERD',
          centreName: 'Erode Collection Centre',
          quantity: 40,
          status: 'Ready for Pickup',
          createdAt: '2026-12-17'
        },
        {
          id: 'ALLOC-2026-002',
          requestId: 'REQ-2026-001',
          shelterId: 'SHL-HOPE',
          shelterName: 'Hope Shelter',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          quantity: 20,
          status: 'In Transit',
          createdAt: '2026-12-17'
        }
      ],

      deliveries: [
        {
          id: 'DEL-2026-001',
          allocationId: 'ALLOC-2026-002',
          requestId: 'REQ-2026-001',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          shelterId: 'SHL-HOPE',
          shelterName: 'Hope Shelter',
          shelterAddress: '14 Hasthampatti Cross Street, Salem',
          quantity: 20,
          volunteerId: 'USR-VOL-KARTHIK',
          volunteerName: 'Karthik Raj',
          pickupConfirmed: true,
          status: 'In Transit',
          proofNotes: '',
          updatedAt: '2026-12-19 10:30 AM'
        },
        {
          id: 'DEL-2026-002',
          allocationId: 'ALLOC-2026-001',
          requestId: 'REQ-2026-001',
          centreId: 'CTR-ERD',
          centreName: 'Erode Collection Centre',
          shelterId: 'SHL-HOPE',
          shelterName: 'Hope Shelter',
          shelterAddress: '14 Hasthampatti Cross Street, Salem',
          quantity: 40,
          volunteerId: null,
          volunteerName: 'Unassigned',
          pickupConfirmed: false,
          status: 'Available',
          proofNotes: '',
          updatedAt: '2026-12-18 04:15 PM'
        },
        {
          id: 'DEL-2026-003',
          allocationId: 'ALLOC-2026-000',
          requestId: 'REQ-2026-003',
          centreId: 'CTR-CBE',
          centreName: 'Coimbatore Collection Centre',
          shelterId: 'SHL-ANBU',
          shelterName: 'Anbu Elders & Care Home',
          shelterAddress: '29 RS Puram West, Coimbatore',
          quantity: 35,
          volunteerId: 'USR-VOL-KARTHIK',
          volunteerName: 'Karthik Raj',
          pickupConfirmed: true,
          status: 'Completed',
          proofNotes: 'Signed by Kavitha Devi at Anbu Home gate.',
          updatedAt: '2026-12-10 05:45 PM'
        }
      ],

      inventoryLogs: [
        {
          id: 'INV-LOG-01',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          type: 'Inbound Donation',
          quantityChange: '+20',
          reference: 'DON-2026-001 (Arun Kumar)',
          date: '2026-12-15'
        },
        {
          id: 'INV-LOG-02',
          centreId: 'CTR-SLM',
          centreName: 'Salem Collection Centre',
          type: 'Shelter Allocation',
          quantityChange: '-20',
          reference: 'ALLOC-2026-002 (Hope Shelter)',
          date: '2026-12-17'
        },
        {
          id: 'INV-LOG-03',
          centreId: 'CTR-ERD',
          centreName: 'Erode Collection Centre',
          type: 'Shelter Allocation',
          quantityChange: '-40',
          reference: 'ALLOC-2026-001 (Hope Shelter)',
          date: '2026-12-17'
        }
      ],

      activityLogs: [
        {
          id: 'ACT-01',
          actor: 'Arun Kumar (Donor)',
          action: 'Submitted 20 Woollen Blankets to Salem Collection Centre',
          timestamp: '2026-12-15 11:20 AM',
          category: 'Donation'
        },
        {
          id: 'ACT-02',
          actor: 'Meena Sundaram (Centre Manager)',
          action: 'Verified DON-2026-001 (+20 blankets added to Salem stock)',
          timestamp: '2026-12-15 02:45 PM',
          category: 'Verification'
        },
        {
          id: 'ACT-03',
          actor: 'Lakshmi Narayanan (Hope Shelter)',
          action: 'Created request REQ-2026-001 for 60 blankets (High urgency)',
          timestamp: '2026-12-16 09:15 AM',
          category: 'Request'
        },
        {
          id: 'ACT-04',
          actor: 'Priya Nair (Admin)',
          action: 'Allocated 40 blankets from Erode + 20 from Salem to Hope Shelter',
          timestamp: '2026-12-17 01:10 PM',
          category: 'Allocation'
        },
        {
          id: 'ACT-05',
          actor: 'Karthik Raj (Volunteer)',
          action: 'Claimed & picked up DEL-2026-001 (20 blankets from Salem to Hope Shelter)',
          timestamp: '2026-12-19 10:30 AM',
          category: 'Delivery'
        }
      ]
    };
  }
};
