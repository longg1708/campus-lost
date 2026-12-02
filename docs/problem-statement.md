# Problem Statement – Team 10 (CampusLost)

> One page maximum. Due end of Session 1 (M0). Commit as `docs/problem-statement.md`.
> GitHub Repository: https://github.com/longg1708/campus-lost

## Team
| Name | Student ID | Starting role |
|------|-----------|---------------|
| Nguyễn Lê Tiểu Long | DE191106 | Product/Spec owner |
| Trần Hồng Quân | DE180166 | Tech lead |
| Lê Văn Minh Nhật | DE180876 | QA/Test lead |
| Tống Viết Huy | DE180940 | Security & DevOps lead |
| Nguyễn Hoàng Quân | DE180552 | Reviewer |

## 1. Who is the user?
University students (years 1–4) studying and living on campus who frequently misplace personal items (student ID cards, keys, chargers, water bottles, AirPods) or find lost items in classrooms, the library, and the canteen.

## 2. What is their pain?
Today, students post lost-and-found notices across multiple unofficial Facebook and Zalo groups. Posts get buried within a few hours, cannot be filtered by item category, location, or status, and rarely get updated once an item is returned. Based on our own team's experience, students waste 15–30 minutes scrolling through unrelated posts and still miss notices about their own items.

## 3. Proposed solution
**CampusLost** is a lightweight web app for campus lost-and-found posts. Students can quickly post a *Lost* or *Found* item with category, location, and contact details, search and filter active posts in seconds, and mark a post as *Resolved* once the item is returned.

## 4. Why now / why us?
The core workflow (CRUD posts, search/filter, authentication with ownership checks, and status updates) is well-scoped for a 9-week course while solving a real daily problem at our university. It can also be extended into a campus utility module for EXE101.

## 5. First guess at the main user flow
1. Open CampusLost and browse recent *Lost* and *Found* posts.
2. Filter or search by keyword, type (*Lost* / *Found*), or location.
3. Create a new post with item title, type, category, location, and contact info.
4. Edit details if needed or mark the post as *Resolved* when the item is returned.
5. Delete the post if posted by mistake.

## 6. Risks and open questions
- **Privacy:** Contact details (phone/Zalo) should be optional or limited to campus email/handle to avoid spam.
- **Abuse / fake posts:** Only the post owner should be allowed to edit or delete their post (enforced on the server once auth is added in US-03).
- **Adoption:** How do we keep the form fast (< 30 seconds to post) so students prefer it over Zalo?
