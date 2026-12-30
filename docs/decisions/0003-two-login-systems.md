# 3. Separate login systems for customers and staff

Decided on December 29, 2026.

## Why we had to choose

Admins can see and change things that customers must never reach. If both used one login system, a single wrong setting could turn a customer into an admin.

## What we decided

There are two login systems with separate accounts:

| | Customers | Staff |
|---|---|---|
| Used by | Website and mobile app | Admin site |
| On our computers (Keycloak) | `upatayo` | `upatayo-staff` |
| Can use after signing in | Everything except `/api/v1/admin` | Only `/api/v1/admin` |

The backend looks at which system signed the person in. `AccessRulesTest` checks that neither side can enter the other, and a browser test checks that a tenant cannot sign in to the admin site. In AWS, these will be two separate Amazon Cognito user pools.

## What it costs

- We set up and maintain two login systems.
- A staff member who also rents through upatayo needs two accounts.
- Browsers share cookies between the sites on `localhost`, so each site needs its own cookie names (`up_web` and `up_admin`).
