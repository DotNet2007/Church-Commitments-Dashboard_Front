# Admin Module — Frontend Integration Guide

This document describes the developer-only Organizations & Users management module in the NestJS backend. It is intended for the frontend team implementing the admin screens and API integration.

## 1. Module overview

The module allows an authorized platform developer to:

- Create an organization together with its first user.
- View all organizations.
- View one organization and its user count.
- Update an organization's code and/or name.
- Activate or deactivate an organization.
- Add users to an existing organization.
- View users belonging to an organization.
- View one user.
- Update a user's username.
- Activate or deactivate a user.
- Reset a user's password.

**Deletion is not supported.** There are no organization-delete or user-delete endpoints. Deactivation is the supported way to disable access while retaining records.

## 2. Base URL and authentication

The controller routes are mounted under:

```text
/api/admin
```

Use the API host configured for the environment, for example:

```text
https://<your-api-host>/api/admin
```

Every endpoint requires a valid JWT bearer token and developer authorization.

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

The backend applies both:

- `AuthGuard('jwt')` to validate the authenticated session.
- `IsDevGuard` to check the authenticated user's database record. The user must have `IsDev = true` and `IsActive = true`.

The frontend must not treat a locally stored `isDev` value as authorization. The backend is authoritative. If an admin request returns `401`, handle it as an expired/invalid authentication session. If it returns `403`, show an access-denied state and do not expose the admin interface to that account.

`IsDev` is not accepted as a writable field in any request. Users created through this module are always created with `isDev: false`.

## 3. Suggested frontend screens

### A. Organizations list

Route suggestion: `/admin/organizations`

Recommended UI:

- Table or cards showing organization name, code, status, user count, and creation date.
- Search/filter controls may be implemented client-side unless a separate backend search endpoint is added.
- Status filter: active only by default; provide an option to include inactive organizations.
- Actions: view details, edit, activate/deactivate.
- Primary action: **Create organization**.

Data source:

```http
GET /api/admin/organizations
```

Include inactive organizations:

```http
GET /api/admin/organizations?includeInactive=true
```

Default behavior excludes inactive organizations. The query parameter is a string and must be set to `true` to include them.

Each organization item is returned in this shape:

```json
{
  "id": 12,
  "code": "ORG001",
  "name": "Alexandria Church",
  "isActive": true,
  "createdAt": "2026-11-29T12:00:00.000Z",
  "usersCount": 8
}
```

`usersCount` is the count of related user records, including inactive users.

### B. Create organization

Suggested UI: a form with an organization section and an initial-user section.

Fields:

| Field | Required | Constraints |
|---|---:|---|
| `code` | Yes | String, 1–20 characters |
| `name` | Yes | String, 1–150 characters |
| `adminUser.username` | Yes | String, 1–50 characters |
| `adminUser.password` | Yes | String, 8–128 characters |

Request:

```http
POST /api/admin/organizations
```

```json
{
  "code": "ORG001",
  "name": "Alexandria Church",
  "adminUser": {
    "username": "churchadmin",
    "password": "StrongPassword123"
  }
}
```

Success response:

```json
{
  "organization": {
    "id": 12,
    "code": "ORG001",
    "name": "Alexandria Church",
    "isActive": true,
    "createdAt": "2026-11-29T12:00:00.000Z"
  },
  "adminUser": {
    "id": 31,
    "organizationId": 12,
    "username": "churchadmin",
    "isActive": true,
    "isDev": false,
    "createdAt": "2026-11-29T12:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z",
    "lastLoginAt": null
  }
}
```

The organization and initial user are created in one database transaction. If either creation fails, neither record is committed.

**Important role note:** The current database schema does not define a separate organization-admin role. The first user is the initial account created for the organization, but this API does not assign it a special role. Do not label it as a privileged organization administrator in the UI unless role support is added separately.

### C. Organization details

Suggested UI: organization summary/header plus a users table.

Data sources:

```http
GET /api/admin/organizations/:id
GET /api/admin/organizations/:id/users
```

Organization details response:

```json
{
  "id": 12,
  "code": "ORG001",
  "name": "Alexandria Church",
  "isActive": true,
  "createdAt": "2026-11-29T12:00:00.000Z",
  "usersCount": 8
}
```

Users list excludes inactive users by default. To include inactive users:

```http
GET /api/admin/organizations/12/users?includeInactive=true
```

Each user item has this shape:

```json
{
  "id": 31,
  "organizationId": 12,
  "username": "churchadmin",
  "isActive": true,
  "isDev": false,
  "createdAt": "2026-11-29T12:00:00.000Z",
  "updatedAt": "2026-11-29T12:00:00.000Z",
  "lastLoginAt": null
}
```

### D. Edit organization

Suggested UI: edit dialog or page with `code` and `name`.

```http
PATCH /api/admin/organizations/:id
```

Both fields are optional; send only changed fields.

```json
{
  "name": "Alexandria Main Church"
}
```

Allowed fields:

| Field | Constraints |
|---|---|
| `code` | String, 1–20 characters |
| `name` | String, 1–150 characters |

Success response is the updated organization object (without `usersCount`).

### E. Activate/deactivate organization

Suggested UI: status toggle or confirmation dialog. Use a confirmation step before deactivation because users in that organization will no longer be able to use the organization normally.

```http
PATCH /api/admin/organizations/:id/status
```

Request:

```json
{
  "isActive": false
}
```

Send `true` to reactivate.

The response is the updated organization object:

```json
{
  "id": 12,
  "code": "ORG001",
  "name": "Alexandria Church",
  "isActive": false,
  "createdAt": "2026-11-29T12:00:00.000Z"
}
```

The backend prevents deactivation if the organization contains an active developer account. In that case it returns `409 Conflict`.

### F. Add user to an organization

Suggested UI: **Add user** action on the organization details page.

```http
POST /api/admin/organizations/:id/users
```

Request:

```json
{
  "username": "accountant",
  "password": "StrongPassword123"
}
```

Constraints:

| Field | Required | Constraints |
|---|---:|---|
| `username` | Yes | String, 1–50 characters |
| `password` | Yes | String, 8–128 characters |

The organization must exist and be active. Usernames are trimmed, converted to lowercase, and globally unique. New users are created with `isDev: false`.

Success response: a user object in the same shape shown in the users list response.

### G. User details

Suggested UI: user detail drawer/page opened from the organization users table.

```http
GET /api/admin/users/:id
```

Response:

```json
{
  "id": 31,
  "organizationId": 12,
  "username": "churchadmin",
  "isActive": true,
  "isDev": false,
  "createdAt": "2026-11-29T12:00:00.000Z",
  "updatedAt": "2026-11-29T12:00:00.000Z",
  "lastLoginAt": null,
  "organization": {
    "id": 12,
    "code": "ORG001",
    "name": "Alexandria Church",
    "isActive": true
  }
}
```

### H. Edit user

Currently, the API supports updating the username only.

```http
PATCH /api/admin/users/:id
```

Request:

```json
{
  "username": "newusername"
}
```

`username` is optional when using the DTO, but send it when making a change. It must be a string of 1–50 characters. The backend trims and lowercases it.

Success response: the updated user object.

### I. Activate/deactivate user

Suggested UI: status toggle or action menu with a confirmation dialog for deactivation.

```http
PATCH /api/admin/users/:id/status
```

Request:

```json
{
  "isActive": false
}
```

Send `true` to reactivate.

Success response: the updated user object.

Changing a user's status increments the user's token version, invalidating existing sessions. The backend prevents deactivation of the last active developer account and returns `409 Conflict` if that rule would be violated.

### J. Reset user password

Suggested UI: a reset-password dialog with new password and confirmation fields. The confirmation field is frontend-only; send only `password` to the API.

```http
PATCH /api/admin/users/:id/password
```

Request:

```json
{
  "password": "NewStrongPassword123"
}
```

Password constraints: string, 8–128 characters.

Success response: the updated user object. The backend hashes the password using Argon2 and increments the user's token version, invalidating existing sessions. Never display or expect a password hash in the response.

## 4. Endpoint reference

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/admin/organizations` | Create organization and initial user |
| `GET` | `/api/admin/organizations` | List active organizations |
| `GET` | `/api/admin/organizations?includeInactive=true` | List all organizations |
| `GET` | `/api/admin/organizations/:id` | Get organization details |
| `PATCH` | `/api/admin/organizations/:id` | Update organization code/name |
| `PATCH` | `/api/admin/organizations/:id/status` | Activate/deactivate organization |
| `POST` | `/api/admin/organizations/:id/users` | Add user to organization |
| `GET` | `/api/admin/organizations/:id/users` | List active users in organization |
| `GET` | `/api/admin/organizations/:id/users?includeInactive=true` | List all users in organization |
| `GET` | `/api/admin/users/:id` | Get user details |
| `PATCH` | `/api/admin/users/:id` | Update username |
| `PATCH` | `/api/admin/users/:id/status` | Activate/deactivate user |
| `PATCH` | `/api/admin/users/:id/password` | Reset user password |

All `:id` path parameters must be integer IDs.

## 5. Validation and error handling

The backend uses a global validation pipe with `whitelist` and `forbidNonWhitelisted` enabled. The frontend should send only the documented request properties. Unknown properties are rejected.

Common HTTP responses to handle:

| Status | Meaning | Suggested frontend behavior |
|---|---|---|
| `400 Bad Request` | Invalid request body or invalid input | Show field/form validation feedback |
| `401 Unauthorized` | Missing, invalid, or expired JWT | Redirect to login or refresh authentication |
| `403 Forbidden` | Authenticated user is not an active developer | Show access denied; do not render admin controls |
| `404 Not Found` | Organization or user ID does not exist | Show not-found feedback and refresh relevant data |
| `409 Conflict` | Duplicate organization code/username or a protected status change | Show the backend message; ask user to choose another code/username or explain why the status change is blocked |

The backend normalizes usernames by trimming whitespace and converting to lowercase. The frontend may also normalize for a consistent experience, but the backend remains authoritative.

## 6. Frontend behavior and UX recommendations

- Keep the admin navigation visible only to a user whose authenticated profile is authorized for developer access. Still rely on backend authorization for every request.
- Show loading, empty, success, and error states for every list and mutation.
- After creating an organization, navigate to its details page or refresh the organization list.
- After adding a user, refresh the selected organization's users list and user count.
- After editing a record, update the displayed details from the response.
- After changing status, update the status indicator and refresh the relevant list.
- Use confirmation dialogs for deactivation and password reset.
- Do not offer delete actions: deletion is not part of this API.
- Do not allow the frontend to edit `isDev`. It is a protected platform-level property.
- Do not display `PasswordHash`; it is never returned by these endpoints.
- Use `createdAt`, `updatedAt`, and `lastLoginAt` as read-only display metadata where useful.

## 7. Current API limitations to account for

These are current backend capabilities, not assumptions about future functionality:

- There is no pagination, sorting, or server-side search endpoint for organizations or users.
- Organization update supports `code` and `name` only.
- User update supports `username` only.
- There is no separate organization-user role or permissions management endpoint.
- There are no delete endpoints.
- There is no endpoint to set or change `isDev`.
- `usersCount` on an organization includes inactive users.
- Organization user listing excludes inactive users unless `includeInactive=true` is supplied.

## 8. End-to-end frontend implementation checklist

- [ ] Add developer-only admin navigation.
- [ ] Build organizations list with active/inactive filtering.
- [ ] Build create-organization form with initial-user fields.
- [ ] Build organization details page and users table.
- [ ] Build edit-organization form.
- [ ] Add organization activate/deactivate confirmation.
- [ ] Build add-user form.
- [ ] Build user details view.
- [ ] Build edit-username form.
- [ ] Add user activate/deactivate confirmation.
- [ ] Build reset-password dialog with password confirmation.
- [ ] Handle `400`, `401`, `403`, `404`, and `409` responses.
- [ ] Confirm there are no delete actions and no editable `isDev` control.


### Normal authenticated organization user

`PATCH /api/organizations/me`

Content type: `multipart/form-data`

Fields:
- `name` (optional string, max 150)
- `logo` (optional image file, max 2 MB)

At least one field must be supplied. The backend gets the user ID from
`req.user.id`, loads that user from SQL Server, and uses that user's
`OrganizationId`. Developer accounts are rejected on this route.

### Developer

`PATCH /api/admin/organizations/:id`

Content type: `multipart/form-data`

Fields:
- `name` (optional string, max 150)
- `code` (optional string, max 20)
- `logo` (optional image file, max 2 MB)

This is the existing developer endpoint, extended to accept a logo. No
additional developer logo endpoint is created.
