# Super Admin Panel Setup Guide

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Create Super Admin Account

Run the setup script to create the initial Super Admin user:

```bash
node scripts/createSuperAdmin.js
```

**Default Credentials:**
- Email: `admin@hospitalos.com`
- Password: `Admin@123456`

⚠️ **IMPORTANT:** Change the password after first login!

### 3. Start Development Server

```bash
npm run dev
```

### 4. Access Super Admin Panel

Navigate to: `http://localhost:5173/super-admin/login`

---

## 📋 Features

### ✅ Implemented Features

- **Authentication**
  - Super Admin login with role validation
  - Protected routes with role-based access control
  - Session management with Firebase Auth

- **Dashboard**
  - Total hospitals count
  - Active/Expired subscriptions statistics
  - Total revenue tracking
  - Expiring soon alerts (30 days)
  - Quick actions

- **Hospital Management**
  - Create new hospitals with multi-step form
  - Upload hospital logos to Firebase Storage
  - Auto-generate unique hospital IDs (HOSP_YYYYMMDD_XXX)
  - View all hospitals with search and filters
  - Hospital details page

- **Subscription Management**
  - Yearly subscription model (₹10,000)
  - Automatic end date calculation
  - Renew subscription
  - Extend subscription
  - Subscription status tracking (Active/Expired/Expiring Soon)

- **Hospital Admin Creation**
  - Create hospital admin accounts during hospital creation
  - Automatic role assignment
  - Hospital ID association

- **Access Control**
  - Activate/Deactivate hospitals
  - Expired subscriptions prevent hospital user login
  - Super Admin has full access

---

## 🗂 Firestore Data Structure

### `hospitals` Collection

```javascript
{
  hospitalId: "HOSP_20260116_001",
  name: "City General Hospital",
  logoUrl: "https://storage.googleapis.com/...",
  address: "123 Main Street",
  city: "Mumbai",
  state: "Maharashtra",
  contact: "+91 9876543210",
  email: "admin@cityhospital.com",
  subscription: {
    plan: "YEARLY",
    amount: 10000,
    startDate: "2026-01-16T00:00:00Z",
    endDate: "2027-01-16T00:00:00Z",
    status: "ACTIVE"
  },
  isActive: true,
  createdAt: "2026-01-16T10:00:00Z",
  createdBy: "superAdminUid"
}
```

### `users` Collection

```javascript
{
  uid: "firebaseAuthUid",
  name: "Dr. Rajesh Kumar",
  email: "rajesh@cityhospital.com",
  role: "SUPER_ADMIN | HOSPITAL_ADMIN | RECEPTIONIST",
  hospitalId: "HOSP_20260116_001", // null for SUPER_ADMIN
  createdAt: "2026-01-16T10:05:00Z",
  createdBy: "superAdminUid"
}
```

---

## 🔐 Firebase Security Rules

### Firestore Rules

Deploy these rules to your Firebase Console:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function getUserRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }
    
    function isSuperAdmin() {
      return isAuthenticated() && getUserRole() == 'SUPER_ADMIN';
    }
    
    function belongsToHospital(hospitalId) {
      return isAuthenticated() && 
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.hospitalId == hospitalId;
    }
    
    match /hospitals/{hospitalId} {
      allow read: if isSuperAdmin() || belongsToHospital(hospitalId);
      allow create, update, delete: if isSuperAdmin();
    }
    
    match /users/{userId} {
      allow read: if isAuthenticated() && (
        isSuperAdmin() || 
        request.auth.uid == userId
      );
      allow create, update, delete: if isSuperAdmin();
    }
  }
}
```

### Storage Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /hospitals/{hospitalId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                      firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.role == 'SUPER_ADMIN';
    }
  }
}
```

---

## 🎯 User Roles

### SUPER_ADMIN
- Full access to all hospitals
- Create/manage hospitals
- Manage subscriptions
- Create hospital admin accounts
- View all data

### HOSPITAL_ADMIN (Future)
- Access only their hospital data
- Manage hospital staff
- Cannot access other hospitals

### RECEPTIONIST (Future)
- Limited access to their hospital
- Patient management
- Appointment scheduling

---

## 🔄 Subscription Workflow

1. **Hospital Creation**
   - Super Admin creates hospital
   - Sets subscription start date
   - End date auto-calculated (+1 year)
   - Status set to ACTIVE

2. **Active Subscription**
   - Hospital users can log in
   - Full system access

3. **Expiring Soon (30 days)**
   - Warning shown on dashboard
   - Hospital still functional

4. **Expired Subscription**
   - Hospital users cannot log in
   - Super Admin can renew/extend
   - Hospital data preserved

---

## 📱 Tech Stack

- **Frontend:** React + Vite
- **Styling:** Tailwind CSS
- **Routing:** React Router v6
- **Backend:** Firebase
  - Authentication
  - Firestore Database
  - Storage
- **Icons:** Lucide React
- **Date Handling:** date-fns
- **Form Validation:** Custom validators

---

## 🛠 Development

### Project Structure

```
src/
├── components/
│   ├── common/          # Reusable UI components
│   ├── layout/          # Layout components
│   └── protected/       # Route protection
├── contexts/            # React contexts
├── pages/
│   └── super-admin/     # Super Admin pages
├── services/            # Firebase services
├── utils/               # Utility functions
└── config/              # Configuration files
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `node scripts/createSuperAdmin.js` - Create Super Admin user

---

## ⚠️ Important Notes

1. **Security Rules:** Deploy Firestore and Storage security rules before production
2. **Environment Variables:** In production, use environment variables for Firebase config
3. **Password Security:** Change default Super Admin password immediately
4. **Data Backup:** Implement regular Firestore backups
5. **Multi-Tenancy:** All hospital data is isolated by `hospitalId`

---

## 🐛 Troubleshooting

### Cannot Login
- Verify Super Admin account exists in Firebase Console
- Check Firebase Authentication is enabled
- Ensure Firestore user document exists

### Logo Upload Fails
- Check Firebase Storage is enabled
- Verify Storage security rules are deployed
- Ensure file size is under 2MB

### Subscription Not Working
- Verify date formats are correct
- Check Firestore hospital document structure
- Ensure subscription status is "ACTIVE"

---

## 📞 Support

For issues or questions, contact the development team.

---

**© 2026 Hospital OS - Multi-Tenant Healthcare Management SaaS**
