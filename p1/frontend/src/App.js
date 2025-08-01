import React, { useState, useEffect } from "react";
import 'bootstrap/dist/css/bootstrap.min.css';

const API_URL = "http://localhost:5000/api";

function App() {
  // Routing & auth
  const [page, setPage] = useState('login'); // "login", "register", "students"
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [message, setMessage] = useState('');

  // Login form
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginErrors, setLoginErrors] = useState({});

  // Register form
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regErrors, setRegErrors] = useState({});

  // Students and courses
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  // Student form (for create/update)
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [studentForm, setStudentForm] = useState({
    name: "",
    dob: "",
    mobileNo: "",
    email: "",
    course_id: ""
  });
  const [studentErrors, setStudentErrors] = useState({});

  // Utility validators
  const isValidEmail = email => /^\S+@\S+\.\S+$/.test(email);
  const isStrongPassword = password => /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/.test(password);

  // -------------------- Registration --------------------
  const handleRegister = async e => {
    e.preventDefault();
    let errs = {};
    if (!regUsername.trim()) errs.username = "Username is required";
    if (!regEmail.trim()) errs.email = "Email is required";
    else if (!isValidEmail(regEmail)) errs.email = "Invalid email";
    if (!regPassword) errs.password = "Password is required";
    else if (!isStrongPassword(regPassword)) errs.password = "Min 6 chars, letters & digits";
    setRegErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      const res = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: regUsername, email: regEmail, password: regPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage("Registration successful! Please login.");
        setPage("login");
        setRegUsername(""); setRegEmail(""); setRegPassword("");
        setRegErrors({});
      } else {
        setMessage(data.error || "Registration failed");
      }
    } catch {
      setMessage("Registration error");
    }
  };

  // -------------------- Login --------------------
  const handleLogin = async e => {
    e.preventDefault();
    let errs = {};
    if (!loginUsername.trim()) errs.username = "Username is required";
    if (!loginPassword) errs.password = "Password is required";
    setLoginErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setPage('students');
        setLoginUsername(''); setLoginPassword('');
        setLoginErrors({});
      } else {
        setMessage(data.error || "Invalid credentials");
      }
    } catch {
      setMessage("Login error");
    }
  };

  // -------------------- Logout --------------------
  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('token');
    setStudents([]);
    setCourses([]);
    setPage('login');
    setMessage("Logged out");
  };

  // -------------------- Fetch students --------------------
  const fetchStudents = async () => {
    try {
      const res = await fetch(`${API_URL}/students`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      const data = await res.json();
      if (res.ok) setStudents(data);
      else setMessage(data.error || "Failed fetching students");
    } catch {
      setMessage("Error fetching students");
    }
  };

  // -------------------- Fetch courses --------------------
  const fetchCourses = async () => {
    try {
      const res = await fetch(`${API_URL}/courses`);
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
      } else {
        setMessage("Failed to fetch courses");
      }
    } catch {
      setMessage("Error fetching courses");
    }
  };

  // Fetch students and courses on entering students page or when token changes
  useEffect(() => {
    if (token && page === 'students') {
      fetchStudents();
      fetchCourses();
    }
  }, [token, page]);

  // -------------------- Delete student --------------------
  const handleDeleteStudent = async (id) => {
    if (!window.confirm("Are you sure to delete this student?")) return;

    try {
      const res = await fetch(`${API_URL}/students/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setMessage("Student deleted successfully");
        fetchStudents();
        setTimeout(() => setMessage(''), 3000);
      } else {
        const data = await res.json();
        setMessage(data.error || "Failed to delete student");
      }
    } catch {
      setMessage("Error deleting student");
    }
  };

  // -------------------- Student form validation --------------------
  const validateStudentForm = () => {
    const errs = {};
    if (!studentForm.name.trim()) errs.name = "Name is required";
    if (!studentForm.dob) errs.dob = "Date of birth is required";
    if (!/^\d{10,15}$/.test(studentForm.mobileNo)) errs.mobileNo = "Mobile must be 10-15 digits";
    if (!isValidEmail(studentForm.email)) errs.email = "Invalid email";
    if (!studentForm.course_id) errs.course_id = "Please select a course";
    setStudentErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // -------------------- Handle student form change --------------------
  const handleStudentInputChange = e => {
    setStudentForm({ ...studentForm, [e.target.name]: e.target.value });
  };

  // -------------------- Open create student form --------------------
  const handleCreateNewStudent = () => {
    setEditStudent(null);
    setStudentForm({ name: "", dob: "", mobileNo: "", email: "", course_id: "" });
    setStudentErrors({});
    setShowStudentForm(true);
  };

  // -------------------- Open edit student form --------------------
  const handleEditStudent = student => {
    setEditStudent(student);
    setStudentForm({
      name: student.name,
      dob: student.dob ? student.dob.substring(0, 10) : "",
      mobileNo: student.mobileNo,
      email: student.email,
      course_id: student.course_id + "",
    });
    setStudentErrors({});
    setShowStudentForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // -------------------- Cancel student form --------------------
  const handleCancelStudentForm = () => {
    setShowStudentForm(false);
    setEditStudent(null);
    setStudentErrors({});
  };

  // -------------------- Submit student form --------------------
  const handleStudentFormSubmit = async e => {
    e.preventDefault();
    if (!validateStudentForm()) return;

    try {
      let res;
      if (editStudent) {
        res = await fetch(`${API_URL}/students/${editStudent.id}`, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(studentForm)
        });
      } else {
        res = await fetch(`${API_URL}/students`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(studentForm)
        });
      }
      if (res.ok) {
        setMessage(`Student ${editStudent ? 'updated' : 'created'} successfully`);
        fetchStudents();
        setShowStudentForm(false);
        setEditStudent(null);
        setTimeout(() => setMessage(''), 3000);
      } else {
        const data = await res.json();
        setMessage(data.error || 'Failed to save student');
      }
    } catch {
      setMessage('Error saving student');
    }
  };

  // ----------- Render Section -----------

  if (page === 'register') {
    return (
      <div className="container mt-5" style={{ maxWidth: 500 }}>
        <h2 className="mb-4">User Registration</h2>
        {message && <div className="alert alert-info">{message}</div>}

        <form onSubmit={handleRegister}>
          <div className="mb-3">
            <label>Username</label>
            <input
              type="text"
              className={`form-control ${regErrors.username ? 'is-invalid' : ''}`}
              value={regUsername}
              onChange={e => setRegUsername(e.target.value)}
            />
            <div className="invalid-feedback">{regErrors.username}</div>
          </div>

          <div className="mb-3">
            <label>Email</label>
            <input
              type="email"
              className={`form-control ${regErrors.email ? 'is-invalid' : ''}`}
              value={regEmail}
              onChange={e => setRegEmail(e.target.value)}
            />
            <div className="invalid-feedback">{regErrors.email}</div>
          </div>

          <div className="mb-3">
            <label>Password</label>
            <input
              type="password"
              className={`form-control ${regErrors.password ? 'is-invalid' : ''}`}
              value={regPassword}
              onChange={e => setRegPassword(e.target.value)}
              placeholder="Min 6 chars, letters & digits"
            />
            <div className="invalid-feedback">{regErrors.password}</div>
          </div>

          <button type="submit" className="btn btn-primary">Register</button>
          <button type="button" className="btn btn-link ms-3" onClick={() => { setPage('login'); setMessage(''); }}>
            Already have an account? Login
          </button>
        </form>
      </div>
    );
  }

  if (page === 'login') {
    return (
      <div className="container mt-5" style={{ maxWidth: 500 }}>
        <h2 className="mb-4">User Login</h2>
        {message && <div className="alert alert-info">{message}</div>}

        <form onSubmit={handleLogin}>
          <div className="mb-3">
            <label>Username</label>
            <input
              type="text"
              className={`form-control ${loginErrors.username ? 'is-invalid' : ''}`}
              value={loginUsername}
              onChange={e => setLoginUsername(e.target.value)}
            />
            <div className="invalid-feedback">{loginErrors.username}</div>
          </div>

          <div className="mb-3">
            <label>Password</label>
            <input
              type="password"
              className={`form-control ${loginErrors.password ? 'is-invalid' : ''}`}
              value={loginPassword}
              onChange={e => setLoginPassword(e.target.value)}
            />
            <div className="invalid-feedback">{loginErrors.password}</div>
          </div>

          <button type="submit" className="btn btn-primary">Login</button>
          <button type="button" className="btn btn-link ms-3" onClick={() => { setPage('register'); setMessage(''); }}>
            Don't have an account? Register
          </button>
        </form>
      </div>
    );
  }

  // Students dashboard
  return (
    <div className="container mt-5">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap">
        <h2>Student Records</h2>
        <div className="mt-2 mt-md-0">
          {!showStudentForm && (
            <button className="btn btn-success me-2" onClick={handleCreateNewStudent}>+ Create New Student</button>
          )}
          <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      {showStudentForm && (
        <form className="mb-4 p-3 border rounded bg-light" onSubmit={handleStudentFormSubmit}>
          <h5>{editStudent ? "Update Student" : "Create New Student"}</h5>

          <div className="row g-3 align-items-end mt-2">
            <div className="col-12 col-md-3">
              <label>Name</label>
              <input
                type="text"
                name="name"
                value={studentForm.name}
                onChange={handleStudentInputChange}
                className={`form-control ${studentErrors.name ? 'is-invalid' : ''}`}
                placeholder="Student Name"
              />
              <div className="invalid-feedback">{studentErrors.name}</div>
            </div>

            <div className="col-12 col-md-2">
              <label>Date of Birth</label>
              <input
                type="date"
                name="dob"
                value={studentForm.dob}
                onChange={handleStudentInputChange}
                className={`form-control ${studentErrors.dob ? 'is-invalid' : ''}`}
              />
              <div className="invalid-feedback">{studentErrors.dob}</div>
            </div>

            <div className="col-12 col-md-2">
              <label>Mobile No</label>
              <input
                type="text"
                name="mobileNo"
                value={studentForm.mobileNo}
                onChange={handleStudentInputChange}
                className={`form-control ${studentErrors.mobileNo ? 'is-invalid' : ''}`}
                placeholder="10-15 digits"
              />
              <div className="invalid-feedback">{studentErrors.mobileNo}</div>
            </div>

            <div className="col-12 col-md-3">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={studentForm.email}
                onChange={handleStudentInputChange}
                className={`form-control ${studentErrors.email ? 'is-invalid' : ''}`}
                placeholder="example@mail.com"
              />
              <div className="invalid-feedback">{studentErrors.email}</div>
            </div>

            <div className="col-12 col-md-2">
              <label>Course</label>
              <select
                name="course_id"
                value={studentForm.course_id}
                onChange={handleStudentInputChange}
                className={`form-control ${studentErrors.course_id ? 'is-invalid' : ''}`}
              >
                <option value="">Select Course</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="invalid-feedback">{studentErrors.course_id}</div>
            </div>

            <div className="col-12 mt-3">
              <button type="submit" className={`btn ${editStudent ? 'btn-success' : 'btn-primary'}`}>
                {editStudent ? "Update" : "Create"}
              </button>
              <button type="button" className="btn btn-secondary ms-2" onClick={handleCancelStudentForm}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="table-responsive">
        <table className="table table-bordered table-striped">
          <thead className="table-dark">
            <tr>
              <th>Name</th>
              <th>Date of Birth</th>
              <th>Mobile No</th>
              <th>Email</th>
              <th>Course</th>
              <th style={{ minWidth: "120px" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr><td colSpan="6" className="text-center">No students found</td></tr>
            ) : (
              students.map(s => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.dob ? s.dob.substring(0, 10) : ''}</td>
                  <td>{s.mobileNo}</td>
                  <td>{s.email}</td>
                  <td>{s.course_name}</td>
                  <td>
                    <button className="btn btn-warning btn-sm me-2" onClick={() => handleEditStudent(s)}>Update</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDeleteStudent(s.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;