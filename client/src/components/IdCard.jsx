import { forwardRef, useState } from 'react';

const IdCard = forwardRef(function IdCard({ student, photoUrl, verified = false }, ref) {
  const [photoFailed, setPhotoFailed] = useState(false);
  return <div className="generated-id" id="generatedId" ref={ref}>
    <div className="id-card-header">
      <img src="/assets/spring-spree-logo-256.webp" alt="Spring Spree Logo" />
      <div><h2>SPRING SPREE '27</h2><p>NIT WARANGAL</p></div>
    </div>
    <div className="id-card-body">
      {photoUrl && !photoFailed ? <img id="previewPhoto" src={photoUrl} alt="Student Photograph" onError={() => setPhotoFailed(true)} />
        : <div className="photo-placeholder" role="img" aria-label="No student photograph">NO PHOTO</div>}
      <div className="id-card-details">
        <h3 id="previewName">{student.name}</h3>
        <p><strong>ROLL NO:</strong> <span id="previewRoll">{student.roll}</span></p>
        <p><strong>EMAIL:</strong> <span id="previewEmail">{student.email}</span></p>
      </div>
    </div>
    <div className="id-card-footer">{verified ? 'STUDENT PROFILE CARD' : 'UNVERIFIED PREVIEW'} · NOT PROOF OF REGISTRATION OR ATTENDANCE</div>
  </div>;
});
export default IdCard;
