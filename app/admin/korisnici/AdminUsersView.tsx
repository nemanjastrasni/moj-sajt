import Image from "next/image"
import Link from "next/link"
import type { PresenceSnapshot } from "@/lib/presence/model"
import { AdminPresenceProvider, GuestPresenceList, UserPresenceCells } from "@/app/components/AdminPresence"
import UiText from "@/app/components/UiText"
import UserRoleButton from "./UserRoleButton"
import UserBlockButton from "./UserBlockButton"

type AdminUser = {id:string;name:string|null;email:string|null;city:string|null;birthYear:number|null;image:string|null;role:string;banned:boolean}
export default function AdminUsersView({users,actorId,snapshot,status="active"}:{users:AdminUser[];actorId:string;snapshot:PresenceSnapshot|null;status?:"active"|"blocked"}) {
  const blockedCount = users.filter(user => user.banned).length
  const visibleUsers = users.filter(user => user.banned === (status === "blocked"))
  return <section className="admin-page">
    <h1>Korisnici</h1>
    <nav className="admin-user-filters" aria-label="Status naloga">
      <Link href="/admin/korisnici" className="ui-button" aria-current={status === "active" ? "page" : undefined}>Aktivni nalozi ({users.length - blockedCount})</Link>
      <Link href="/admin/korisnici?status=blocked" className="ui-button" aria-current={status === "blocked" ? "page" : undefined}>Blokirani nalozi ({blockedCount})</Link>
    </nav>
    <p className="admin-user-hint">{status === "blocked" ? "Odblokiranjem se nalog vraća među aktivne i korisnik ponovo dobija pristup. Sadržaj naloga je sačuvan." : "Blokirani nalozi se prikazuju u posebnoj listi, gde ih možeš odblokirati."}</p>
    <AdminPresenceProvider key={snapshot?.checkedAt ?? "unavailable"} initial={snapshot}>
      <div className="admin-table-scroll" role="region" aria-label="Korisnici i prisustvo" tabIndex={0}><table className="admin-table admin-users">
        <thead><tr>
          <th scope="col">Slika</th><th scope="col">Ime</th><th scope="col">Email</th><th scope="col">Grad</th><th scope="col">God.</th><th scope="col">Uloga</th><th scope="col">Online</th>
          <th scope="col"><UiText text="Zemlja posete (priblizno)" /></th><th scope="col">Poslednja aktivnost</th><th scope="col">Status</th><th scope="col">Akcije</th>
        </tr></thead>
        <tbody>{visibleUsers.length === 0 && <tr><td colSpan={11}>{status === "blocked" ? "Nema blokiranih naloga." : "Nema aktivnih naloga."}</td></tr>}{visibleUsers.map(user=><tr key={user.id}>
          <td>{user.image ? <Image src={user.image} width={32} height={32} unoptimized alt="" className="h-8 w-8 rounded-full object-cover" /> : "-"}</td>
          <td>{user.name || "-"}</td><td data-label="Email">{user.email}</td><td data-label="Grad">{user.city || "-"}</td><td data-label="Godište">{user.birthYear || "-"}</td><td data-label="Uloga">{user.role === "admin" ? "Admin" : user.role === "user" ? "Korisnik" : user.role}</td>
          <UserPresenceCells userId={user.id} />
          <td data-label="Status">{user.banned ? "Blokiran" : "Aktivan"}</td>
          <td data-label="Akcije"><div className="admin-row-actions">{!user.banned && <UserRoleButton key={user.id + user.role} user={user} currentId={actorId} />}
            {user.id !== actorId && <UserBlockButton user={user} />}
          </div></td>
        </tr>)}</tbody>
      </table></div>
      <GuestPresenceList />
    </AdminPresenceProvider>
  </section>
}
