import { openContactEmail } from "../utils/contact";

// The address is assembled in the browser only, as on the original site.
export default function EmailLink({ children = "Email" }) {
  return (
    <button type="button" className="linklike" onClick={openContactEmail}>
      {children}
    </button>
  );
}
