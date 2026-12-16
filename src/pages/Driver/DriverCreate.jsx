import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";
import { FiCamera, FiChevronRight } from "react-icons/fi";
import { addDriver } from "./driverStore";
import styles from "./DriverCreate.module.css";

const GENDERS = ["Male", "Female", "Other"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const LICENSE_CLASSES = ["LMV", "HMV", "MCWG", "Transport", "Trailer"];
const BACKGROUND_STATUSES = ["Pending", "Cleared", "Rejected"];

/**
 * DriverCreate
 * Full-page "Driver Registration" form (navigated to from an "Add Driver"
 * button on the Driver list page). Captures identity/personal details,
 * address, license & professional credentials, and verification status.
 * On save, persists via driverStore.addDriver() and returns to /drivers.
 */
const DriverCreate = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [aadharDocName, setAadharDocName] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: "",
      dob: "",
      gender: "",
      bloodGroup: "",
      mobile: "",
      emergencyNumber: "",
      aadharNumber: "",
      permanentAddress: "",
      sameAsPermanent: false,
      currentAddress: "",
      licenseNumber: "",
      licenseClass: "",
      licenseExpiryDate: "",
      dateOfJoining: "",
      yearsOfExperience: "",
      backgroundCheckStatus: "Pending",
      status: "Active",
    },
  });

  const sameAsPermanent = watch("sameAsPermanent");
  const permanentAddress = watch("permanentAddress");

  // Mirror Permanent Address into Current Address while the checkbox is
  // ticked, same pattern as the "Same Customer From - To" logic in TripCreate.
  useEffect(() => {
    if (sameAsPermanent) {
      setValue("currentAddress", permanentAddress);
    }
  }, [sameAsPermanent, permanentAddress, setValue]);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleAadharDocChange = (e) => {
    const file = e.target.files?.[0];
    setAadharDocName(file ? file.name : "");
  };

  const onSubmit = (data) => {
    const newDriver = {
      id: data.licenseNumber,
      name: data.name,
      photoDataUrl: photoPreview,
      dob: data.dob,
      gender: data.gender,
      bloodGroup: data.bloodGroup,
      mobile: data.mobile,
      emergencyNumber: data.emergencyNumber,
      aadharNumber: data.aadharNumber,
      aadharDocName: aadharDocName,
      permanentAddress: data.permanentAddress,
      sameAsPermanent: data.sameAsPermanent,
      currentAddress: data.sameAsPermanent ? data.permanentAddress : data.currentAddress,
      licenseNumber: data.licenseNumber,
      licenseClass: data.licenseClass,
      licenseExpiryDate: data.licenseExpiryDate,
      dateOfJoining: data.dateOfJoining,
      yearsOfExperience: Number(data.yearsOfExperience) || 0,
      backgroundCheckStatus: data.backgroundCheckStatus,
      status: data.status,
    };

    addDriver(newDriver);

    Swal.fire({
      icon: "success",
      title: "Driver registered",
      text: `${newDriver.name} (${newDriver.licenseNumber}) added to the fleet.`,
      confirmButtonColor: "var(--fg-sky-700)",
      timer: 2000,
      showConfirmButton: false,
    });

    navigate("/drivers");
  };

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/drivers">Drivers</Link>
        <FiChevronRight size={12} />
        <span>Add New Driver</span>
      </div>

      <div className={styles.pageHeader}>
        <h3>Driver Registration</h3>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className={styles.card}>
          {/* ---------- Photo + Name ---------- */}
          <div className={styles.topRow}>
            <button
              type="button"
              className={styles.photoUpload}
              onClick={() => fileInputRef.current?.click()}
            >
              {photoPreview ? (
                <img src={photoPreview} alt="Driver" className={styles.photoPreview} />
              ) : (
                <>
                  <FiCamera size={20} />
                  <span>Upload Photo</span>
                </>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePhotoChange}
            />

            <div className={styles.field}>
              <label className={styles.label}>
                Driver Full Name <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="Enter driver's full legal name"
                {...register("name", { required: true })}
              />
              {errors.name && <p className={styles.errorText}>Driver's full name is required</p>}
            </div>
          </div>

          {/* ---------- Personal Details ---------- */}
          <div className={styles.sectionDivider}>
            <span>Personal Details</span>
          </div>

          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>Date of Birth</label>
              <input type="date" className={styles.input} {...register("dob")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Gender</label>
              <select className={styles.input} {...register("gender")}>
                <option value="">Select Gender</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Blood Group</label>
              <select className={styles.input} {...register("bloodGroup")}>
                <option value="">Select Group</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Mobile Number <span className={styles.required}>*</span>
              </label>
              <div className={styles.prefixInput}>
                <span>+91</span>
                <input
                  className={styles.input}
                  placeholder="98765 43210"
                  {...register("mobile", { required: true })}
                />
              </div>
              {errors.mobile && <p className={styles.errorText}>Mobile number is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Emergency Number</label>
              <div className={styles.prefixInput}>
                <span>+91</span>
                <input className={styles.input} placeholder="98765 00000" {...register("emergencyNumber")} />
              </div>
            </div>
          </div>

          {/* ---------- Identity & Address ---------- */}
          <div className={styles.sectionDivider}>
            <span>Identity &amp; Address</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>
                Aadhar Card Number <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="XXXX XXXX XXXX"
                {...register("aadharNumber", { required: true })}
              />
              {errors.aadharNumber && <p className={styles.errorText}>Aadhar number is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Permanent Address</label>
              <textarea
                className={styles.textarea}
                rows={2}
                placeholder="Enter full address..."
                {...register("permanentAddress")}
              />
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Aadhar Document</label>
              <label className={styles.fileInputWrap}>
                <span className={styles.chooseFileBtn}>Choose File</span>
                <span className={styles.fileNameText}>{aadharDocName || "No file chosen"}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={handleAadharDocChange} />
              </label>
              <p className={styles.hint}>Max 5MB (PDF/JPG)</p>
            </div>

            <div className={styles.field}>
              <label className={styles.checkboxRow}>
                <input type="checkbox" {...register("sameAsPermanent")} />
                Current address same as permanent
              </label>
              <label className={styles.label}>Current Address</label>
              <textarea
                className={styles.textarea}
                rows={2}
                placeholder="Enter current address..."
                disabled={sameAsPermanent}
                {...register("currentAddress")}
              />
            </div>
          </div>

          {/* ---------- Professional Credentials ---------- */}
          <div className={styles.sectionDivider}>
            <span>Professional Credentials</span>
          </div>

          <div className={styles.fieldRow3}>
            <div className={styles.field}>
              <label className={styles.label}>
                Driving License Number <span className={styles.required}>*</span>
              </label>
              <input
                className={styles.input}
                placeholder="E.G. DL-1420110012345"
                {...register("licenseNumber", { required: true })}
              />
              {errors.licenseNumber && <p className={styles.errorText}>License number is required</p>}
            </div>
            <div className={styles.field}>
              <label className={styles.label}>License Class</label>
              <select className={styles.input} {...register("licenseClass")}>
                <option value="">Select Class</option>
                {LICENSE_CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>
                License Expiry Date <span className={styles.required}>*</span>
              </label>
              <input
                type="date"
                className={styles.input}
                {...register("licenseExpiryDate", { required: true })}
              />
              {errors.licenseExpiryDate && <p className={styles.errorText}>Expiry date is required</p>}
            </div>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Date of Joining</label>
              <input type="date" className={styles.input} {...register("dateOfJoining")} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Years of Experience</label>
              <input
                type="number"
                className={styles.input}
                placeholder="e.g. 5"
                {...register("yearsOfExperience", { min: 0 })}
              />
            </div>
          </div>

          {/* ---------- Verification & Status ---------- */}
          <div className={styles.sectionDivider}>
            <span>Verification &amp; Status</span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <label className={styles.label}>Background Check Status</label>
              <select className={styles.input} {...register("backgroundCheckStatus")}>
                {BACKGROUND_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Driver Status</label>
              <div className={styles.radioGroup}>
                <label className={styles.radioOption}>
                  <input type="radio" value="Active" {...register("status")} />
                  Active
                </label>
                <label className={styles.radioOption}>
                  <input type="radio" value="Inactive" {...register("status")} />
                  Inactive
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <button type="button" className={styles.cancelBtn} onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className={styles.submitBtn}>
            Save Driver
          </button>
        </div>
      </form>
    </div>
  );
};

export default DriverCreate;
