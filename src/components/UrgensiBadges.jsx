import { URGENSI } from "../constants";
import { getDampak } from "../utils/lokasi";

export default function UrgensiBadge({ report }) {
    const { urgensi } = getDampak(report);
    const warna = URGENSI[urgensi];
    return (
        <span
            className="urgensi-badge"
            style={{ color: warna.warna, background: warna.latar, borderColor: warna.warna }}
        >
            Urgensi {urgensi}
        </span>
    );
}