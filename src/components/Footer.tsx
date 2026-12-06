import { FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa";

interface FooterProps {
  onHome: () => void;
}

export const Footer = ({ onHome }: FooterProps) => (
  <div className="wao-landing">
    <footer className="wao-footer">
      <a
        className="wao-brand"
        href="#accueil"
        aria-label="WAO - Accueil"
        onClick={(event) => {
          event.preventDefault();
          onHome();
        }}
      >
        <img src="/logowao.png" alt="Logo WAO" />
        <span>
          <strong>WIDE ANGLE</strong>
          <div className="font-bold text-secondary py-0.5">OBSERVATORY</div>
        </span>
      </a>
      <p>Observatoire des Industries Culturelles & Créatives Tunisiennes</p>
      <span className="wao-footer-credit">
        Un projet porté par les étudiants de la 4ème cohorte du Master
        Professionnel MEMICC de l’ESSECT.
      </span>
      <div className="wao-footer-social" id="reseaux">
        <span className="wao-footer-social-label">SUIVEZ-NOUS</span>
        <div className="wao-footer-social-links">
          <a
            href="https://www.linkedin.com/"
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn WAO"
          >
            <FaLinkedinIn size={18} /> LinkedIn
          </a>
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram WAO"
          >
            <FaInstagram size={18} /> Instagram
          </a>
          <a
            href="https://www.facebook.com/"
            target="_blank"
            rel="noreferrer"
            aria-label="Facebook WAO"
          >
            <FaFacebookF size={18} /> Facebook
          </a>
        </div>
      </div>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        Retour en haut ↑
      </button>
    </footer>
  </div>
);
