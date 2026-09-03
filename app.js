// State Management
let courses = [];
let blockRequirements = (typeof INITIAL_BLOCK_REQ !== 'undefined') ? INITIAL_BLOCK_REQ : {
  '(1) TOAN': { req_tc: 22 },
  '(2) KHTN': { req_tc: 8 },
  '(3) CHINHTRI': { req_tc: 13 },
  '(4) NGOAINGU': { req_tc: 8 },
  '(5) NHAPMON': { req_tc: 3 },
  '(6) GDQP': { req_tc: 0 },
  '(7) GDTC_HP1': { req_tc: 0 },
  '(8) GDTC_HP2': { req_tc: 0 },
  '(9) KTCN_MTNNCN': { req_tc: 3 },
  '(10) BATBUOC_NGANH': { req_tc: 13 },
  '(11) MORONG_TAINANG': { req_tc: 0 },
  '(12) BATBUOC_COSONGANH': { req_tc: 21 },
  '(13) NGOAICTDT': { req_tc: 0 }
};

// Convert score 10 to Letter Grade & GPA 4.0 based on user's exact specification
function convertScore(score10) {
  if (score10 === null || score10 === undefined || score10 === '' || isNaN(score10)) {
    return { letter: '--', gpa4: null, badgeClass: 'badge-none' };
  }
  const score = parseFloat(score10);
  if (score > 10.0) {
    // Exempt / Passed non-gpa scores (e.g., 12.0 for English, 21.0 for GDQP)
    return { letter: '--', gpa4: null, badgeClass: 'badge-none' };
  }
  if (score >= 8.5) return { letter: 'A', gpa4: 4.0, badgeClass: 'badge-A' };
  if (score >= 8.0) return { letter: 'B+', gpa4: 3.5, badgeClass: 'badge-Bplus' };
  if (score >= 7.0) return { letter: 'B', gpa4: 3.0, badgeClass: 'badge-B' };
  if (score >= 6.0) return { letter: 'C+', gpa4: 2.5, badgeClass: 'badge-Cplus' };
  if (score >= 5.0) return { letter: 'C', gpa4: 2.0, badgeClass: 'badge-C' };
  return { letter: 'F', gpa4: 0.0, badgeClass: 'badge-F' };
}

function renderStudentInfo() {
  const sId = document.getElementById('studentIdVal');
  const cCode = document.getElementById('classCodeVal');
  const prog = document.getElementById('programVal');
  
  if (typeof STUDENT_INFO !== 'undefined' && STUDENT_INFO) {
    if (sId && STUDENT_INFO.studentId) sId.textContent = STUDENT_INFO.studentId;
    if (cCode && STUDENT_INFO.classCode) cCode.textContent = STUDENT_INFO.classCode;
    if (prog && STUDENT_INFO.programName) prog.textContent = STUDENT_INFO.programName;
  }
}

// Load data from localStorage or initial constant
function initData() {
  if (typeof INITIAL_BLOCK_REQ !== 'undefined') {
    blockRequirements = INITIAL_BLOCK_REQ;
  }

  const saved = localStorage.getItem('user_courses_v3');
  if (saved) {
    try {
      courses = JSON.parse(saved);
    } catch(e) {
      courses = JSON.parse(JSON.stringify(INITIAL_COURSES));
    }
  } else {
    courses = JSON.parse(JSON.stringify(INITIAL_COURSES));
  }
  
  if (!courses || !Array.isArray(courses) || courses.length === 0) {
    courses = JSON.parse(JSON.stringify(INITIAL_COURSES));
  }

  // Ensure every course has a unique id & enabled flag
  courses.forEach((c, idx) => {
    if (!c.id) c.id = 'c_' + (idx + 1) + '_' + Date.now();
    if (c.enabled === undefined) c.enabled = true;
  });
  
  renderStudentInfo();
  populateFilterOptions();
  renderApp();
}

function saveData() {
  localStorage.setItem('user_courses_v3', JSON.stringify(courses));
}

// Calculate Metrics (Weighted Average: Sum(Score * Credits) / Sum(Credits))
function calculateMetrics() {
  let totalTC_Earned = 0;
  let totalTC_GPA = 0;
  let totalPoints10 = 0;
  let totalPoints4 = 0;
  
  let gradeCounts = { 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'F': 0 };

  courses.forEach(c => {
    if (!c.enabled) return;
    
    const conv = convertScore(c.score10);
    const tc = parseFloat(c.tc) || 0;
    const score10 = (c.score10 !== null && c.score10 !== undefined && c.score10 !== '') ? parseFloat(c.score10) : null;
    
    // Check if course is passed (score >= 5.0 or non-gpa pass > 10)
    const isPassed = (score10 !== null && (score10 >= 5.0 || score10 > 10.0)) || c.passed;
    if (isPassed && tc > 0) {
      totalTC_Earned += tc;
    }
    
    // Weighted Average calculation: ONLY for courses with TC > 0 and valid score <= 10
    if (conv.gpa4 !== null && tc > 0 && score10 !== null && score10 <= 10.0) {
      totalTC_GPA += tc;
      totalPoints10 += (score10 * tc);
      totalPoints4 += (conv.gpa4 * tc);
      
      if (gradeCounts[conv.letter] !== undefined) {
        gradeCounts[conv.letter]++;
      }
    }
  });

  const gpa10 = totalTC_GPA > 0 ? (totalPoints10 / totalTC_GPA) : 0;
  const gpa4 = totalTC_GPA > 0 ? (totalPoints4 / totalTC_GPA) : 0;

  return {
    totalTC_Earned,
    totalTC_GPA,
    gpa10: gpa10.toFixed(3),
    gpa4: gpa4.toFixed(3),
    gradeCounts
  };
}

// Populate Filter Options
function populateFilterOptions() {
  const select = document.getElementById('blockFilter');
  if (!select) return;
  
  const blocks = [...new Set(courses.map(c => c.block))].filter(Boolean);
  select.innerHTML = '<option value="">-- Tất cả khối kiến thức --</option>';
  blocks.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b;
    opt.textContent = b;
    select.appendChild(opt);
  });
}

// Render Summary Cards
function renderMetrics() {
  const metrics = calculateMetrics();
  
  document.getElementById('valGpa4').textContent = metrics.gpa4;
  document.getElementById('valGpa10').textContent = metrics.gpa10;
  document.getElementById('valTCEarned').textContent = metrics.totalTC_Earned;
  document.getElementById('valTCGpa').textContent = metrics.totalTC_GPA;
  
  // Rating status
  const gpaVal = parseFloat(metrics.gpa4);
  let statusText = 'Xuất sắc';
  if (gpaVal < 2.0) statusText = 'Yếu';
  else if (gpaVal < 2.5) statusText = 'Trung bình';
  else if (gpaVal < 3.2) statusText = 'Khá';
  else if (gpaVal < 3.6) statusText = 'Giỏi';
  document.getElementById('gpaStatus').textContent = statusText;
}

// Render Knowledge Blocks Sidebar
function renderBlocksSidebar() {
  const container = document.getElementById('blocksContainer');
  if (!container) return;
  container.innerHTML = '';
  
  const blockStats = {};
  courses.forEach(c => {
    if (!c.enabled) return;
    const b = c.block || 'Khác';
    if (!blockStats[b]) blockStats[b] = { earned: 0, total: 0 };
    const tc = parseFloat(c.tc) || 0;
    if (tc > 0) {
      blockStats[b].total += tc;
      if ((c.score10 >= 5.0 || c.score10 > 10.0 || c.passed)) {
        blockStats[b].earned += tc;
      }
    }
  });

  Object.keys(blockRequirements).forEach(b => {
    const req = blockRequirements[b].req_tc;
    const current = blockStats[b] ? blockStats[b].earned : 0;
    const pct = req > 0 ? Math.min(100, Math.round((current / req) * 100)) : 100;
    
    const div = document.createElement('div');
    div.className = 'block-item';
    div.innerHTML = `
      <div class="block-header">
        <span>${b}</span>
        <span>${current} / ${req > 0 ? req : 'Không Y/C'} TC</span>
      </div>
      <div class="block-progress-bg">
        <div class="block-progress-fill" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(div);
  });
}

// Sorting state
let currentSort = {
  column: 'default', // 'default' | 'code' | 'name' | 'tc' | 'score' | 'gpa'
  direction: 'asc'   // 'asc' | 'desc'
};

// Toggle sorting by clicking on table header
function toggleSortColumn(col) {
  const sortSelect = document.getElementById('sortSelect');
  if (currentSort.column === col) {
    currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
  } else {
    currentSort.column = col;
    // Default order for scores & credits is desc (cao nhất trước), otherwise asc
    currentSort.direction = (col === 'score' || col === 'gpa' || col === 'tc') ? 'desc' : 'asc';
  }

  // Sync with sort dropdown if mapping exists
  if (sortSelect) {
    const key = `${currentSort.column}_${currentSort.direction}`;
    if (sortSelect.querySelector(`option[value="${key}"]`)) {
      sortSelect.value = key;
    } else {
      sortSelect.value = 'default';
    }
  }

  renderTable();
}

// Update Sort Icons in Table Header
function updateSortIcons() {
  const cols = ['code', 'name', 'tc', 'score', 'gpa'];
  cols.forEach(col => {
    const icon = document.getElementById(`sortIcon_${col}`);
    if (!icon) return;
    if (currentSort.column === col) {
      icon.className = `fas fa-sort-${currentSort.direction === 'asc' ? 'up' : 'down'} sort-icon active`;
    } else {
      icon.className = 'fas fa-sort sort-icon';
    }
  });
}

// Render Course Table
function renderTable() {
  const tbody = document.getElementById('courseTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const search = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const filterBlock = document.getElementById('blockFilter')?.value || '';
  const filterStatus = document.getElementById('statusFilter')?.value || '';

  // 1. Filtering
  let filtered = courses.filter(c => {
    const matchSearch = (c.code || '').toLowerCase().includes(search) || (c.name || '').toLowerCase().includes(search);
    const matchBlock = !filterBlock || c.block === filterBlock;

    let matchStatus = true;
    const score = (c.score10 !== null && c.score10 !== undefined && c.score10 !== '') ? parseFloat(c.score10) : null;
    const conv = convertScore(c.score10);

    if (filterStatus === 'gpa') {
      matchStatus = conv.gpa4 !== null && score !== null && score <= 10.0 && (parseFloat(c.tc) || 0) > 0;
    } else if (filterStatus === 'exempt') {
      matchStatus = (score !== null && score > 10.0) || (parseFloat(c.tc) === 0 && c.passed) || (c.gradeChar === '--' && c.passed);
    } else if (filterStatus === 'high') {
      matchStatus = score !== null && score <= 10.0 && (score >= 8.5 || conv.letter === 'A' || conv.letter === 'A+');
    } else if (filterStatus === 'medium') {
      matchStatus = score !== null && score <= 10.0 && score >= 5.0 && score < 8.5;
    } else if (filterStatus === 'failed') {
      matchStatus = score !== null && score < 5.0;
    } else if (filterStatus === 'unscored') {
      matchStatus = score === null;
    }

    return matchSearch && matchBlock && matchStatus;
  });

  // 2. Sorting
  filtered.sort((a, b) => {
    if (currentSort.column === 'default') {
      const sttA = parseFloat(a.stt) || 9999;
      const sttB = parseFloat(b.stt) || 9999;
      return sttA - sttB;
    }

    const dir = currentSort.direction === 'asc' ? 1 : -1;

    if (currentSort.column === 'code') {
      return dir * (a.code || '').localeCompare(b.code || '');
    }

    if (currentSort.column === 'name') {
      return dir * (a.name || '').localeCompare(b.name || '', 'vi');
    }

    if (currentSort.column === 'tc') {
      const tcA = parseFloat(a.tc) || 0;
      const tcB = parseFloat(b.tc) || 0;
      return dir * (tcA - tcB);
    }

    if (currentSort.column === 'score') {
      // Prioritize scored courses over non-scored or exempt
      const numA = (a.score10 !== null && a.score10 !== undefined && a.score10 !== '') ? parseFloat(a.score10) : -1;
      const numB = (b.score10 !== null && b.score10 !== undefined && b.score10 !== '') ? parseFloat(b.score10) : -1;
      
      // Keep exempt/special courses (>10) at bottom or distinct
      const effA = numA > 10 ? -0.5 : numA;
      const effB = numB > 10 ? -0.5 : numB;
      return dir * (effA - effB);
    }

    if (currentSort.column === 'gpa') {
      const gpaA = convertScore(a.score10).gpa4 ?? -1;
      const gpaB = convertScore(b.score10).gpa4 ?? -1;
      return dir * (gpaA - gpaB);
    }

    return 0;
  });

  updateSortIcons();

  if (filtered.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="8" style="text-align: center; color: var(--text-muted); padding: 24px;">Không tìm thấy môn học nào phù hợp với bộ lọc hiện tại.</td>`;
    tbody.appendChild(tr);
    return;
  }

  filtered.forEach(c => {
    const conv = convertScore(c.score10);
    const tr = document.createElement('tr');
    
    const scoreVal = (c.score10 !== null && c.score10 !== undefined) ? c.score10 : '';

    tr.innerHTML = `
      <td style="text-align: center;">
        <label class="toggle-switch">
          <input type="checkbox" ${c.enabled ? 'checked' : ''} onchange="toggleCourseEnabled('${c.id}')">
          <span class="slider"></span>
        </label>
      </td>
      <td><span class="course-code">${c.code}</span></td>
      <td>
        <div class="course-name">${c.name}</div>
        <div class="course-block">${c.block} (${c.type || 'BB'})</div>
      </td>
      <td style="text-align: center; font-weight: 700;">${c.tc}</td>
      <td style="text-align: center;">
        <input type="number" step="0.1" min="0" max="10" 
               class="score-input" 
               value="${scoreVal}" 
               placeholder="--"
               oninput="updateCourseScore('${c.id}', this.value)">
      </td>
      <td style="text-align: center;">
        <span class="badge-grade ${conv.badgeClass}">${conv.letter}</span>
      </td>
      <td style="text-align: center; font-weight: 700; color: var(--accent-cyan);">
        ${conv.gpa4 !== null ? conv.gpa4.toFixed(1) : '--'}
      </td>
      <td style="text-align: center;">
        <button class="btn btn-danger" style="padding: 4px 8px; font-size: 0.75rem;" onclick="deleteCourse('${c.id}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Event Handlers for course modifications
function updateCourseScore(id, val) {
  const c = courses.find(item => item.id === id);
  if (c) {
    if (val === '' || val === null) {
      c.score10 = null;
    } else {
      const num = parseFloat(val);
      c.score10 = isNaN(num) ? null : num;
    }
    saveData();
    renderApp(false); // don't re-render entire table to keep input focus
    
    // update letter and gpa badge for this row specifically
    const conv = convertScore(c.score10);
    const trs = document.querySelectorAll('#courseTableBody tr');
    trs.forEach(tr => {
      const codeSpan = tr.querySelector('.course-code');
      if (codeSpan && codeSpan.textContent === c.code) {
        const badgeSpan = tr.querySelector('.badge-grade');
        if (badgeSpan) {
          badgeSpan.className = `badge-grade ${conv.badgeClass}`;
          badgeSpan.textContent = conv.letter;
        }
        const gpaCell = tr.children[6];
        if (gpaCell) {
          gpaCell.textContent = conv.gpa4 !== null ? conv.gpa4.toFixed(1) : '--';
        }
      }
    });
  }
}

function toggleCourseEnabled(id) {
  const c = courses.find(item => item.id === id);
  if (c) {
    c.enabled = !c.enabled;
    saveData();
    renderApp();
  }
}

function deleteCourse(id) {
  if (confirm('Bạn có chắc muốn xóa môn học này khỏi danh sách thử nghiệm?')) {
    courses = courses.filter(c => c.id !== id);
    saveData();
    renderApp();
  }
}

function setTargetPreset(val) {
  const input = document.getElementById('targetGpaInput');
  if (input) {
    input.value = val;
    calculateTargetGPA();
  }
}

// Target GPA Simulation & Scenario Generator (Purely Credit-Based)
function generateScenarios(neededGPA4, futureTC, currentTC, currentGPA4, targetGPA) {
  if (futureTC <= 0) return '';

  const totalFutureTC = Math.round(futureTC);

  // Helper to format credit breakdown formula string
  function formatCreditFormula(x, y, z, w) {
    let parts = [];
    if (x > 0) parts.push(`<b>${x} TC</b> <span class="badge-grade badge-A">A</span>`);
    if (y > 0) parts.push(`<b>${y} TC</b> <span class="badge-grade badge-Bplus">B+</span>`);
    if (z > 0) parts.push(`<b>${z} TC</b> <span class="badge-grade badge-B">B</span>`);
    if (w > 0) parts.push(`<b>${w} TC</b> <span class="badge-grade badge-Cplus">C+</span>`);
    return parts.join(' + ');
  }

  // 1. Scenario 1: Balanced (Only A & B+)
  let s1_xA = 0;
  if (neededGPA4 > 3.5) {
    s1_xA = Math.min(totalFutureTC, Math.ceil(totalFutureTC * (neededGPA4 - 3.5) / 0.5));
  } else if (neededGPA4 > 3.0) {
    s1_xA = Math.max(0, Math.ceil(totalFutureTC * (neededGPA4 - 3.0) / 0.5));
  }
  let s1_yBPlus = totalFutureTC - s1_xA;
  let s1_avg = (4.0 * s1_xA + 3.5 * s1_yBPlus) / totalFutureTC;

  // 2. Scenario 2: Minimum A (With some B grade credits)
  let s2_zB = Math.min(totalFutureTC - s1_xA, Math.round(totalFutureTC * 0.25)); // ~25% credits of B
  let remainingTC2 = totalFutureTC - s2_zB;
  let neededPoints2 = neededGPA4 * totalFutureTC - 3.0 * s2_zB;
  let s2_xA = Math.min(remainingTC2, Math.max(0, Math.ceil((neededPoints2 - 3.5 * remainingTC2) / 0.5)));
  let s2_yBPlus = remainingTC2 - s2_xA;
  let s2_avg = (4.0 * s2_xA + 3.5 * s2_yBPlus + 3.0 * s2_zB) / totalFutureTC;

  // 3. Scenario 3: High Safety Buffer (Extra A credits for Excellence/Top Honors)
  let s3_xA = Math.min(totalFutureTC, s1_xA + Math.round(totalFutureTC * 0.25)); // +25% extra A
  let s3_yBPlus = totalFutureTC - s3_xA;
  let s3_avg = (4.0 * s3_xA + 3.5 * s3_yBPlus) / totalFutureTC;

  const isExcellentMode = targetGPA >= 3.60;
  const headerIcon = isExcellentMode ? '🏆' : '🎯';
  const headerTitle = isExcellentMode ? `Kịch Bản Chinh Phục Bằng Xuất Sắc (GPA ≥ 3.60)` : `Gợi Ý Kịch Bản Theo Tín Chỉ`;
  const pctA = Math.round((s1_xA / totalFutureTC) * 100);

  return `
    <div class="scenarios-header">
      <span style="font-size:1rem;">${headerIcon}</span>
      <span><b>${headerTitle}</b> (${totalFutureTC} TC còn lại):</span>
    </div>

    ${isExcellentMode ? `
    <div style="background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); border-radius:6px; padding:8px 12px; margin-top:8px; font-size:0.8rem; color:#fff;">
      <i class="fas fa-bullseye" style="color:var(--accent-emerald);"></i> Tỷ lệ tín chỉ A tối thiểu để giữ Bằng Xuất Sắc: <b>${pctA}% tổng số TC còn lại</b> (${s1_xA} / ${totalFutureTC} TC).
    </div>
    ` : ''}

    <div class="scenario-card">
      <div class="scenario-title">
        <span>🏆 Kịch bản 1: Xuất sắc Vừa Đủ (Tiết kiệm TC A nhất)</span>
        <span style="color:var(--accent-emerald);">ĐTB 4.0: ${s1_avg.toFixed(3)}</span>
      </div>
      <div class="scenario-formula">${formatCreditFormula(s1_xA, s1_yBPlus, 0, 0)}</div>
      <div class="scenario-desc">Phân bổ vừa đủ ${s1_xA} TC điểm A và ${s1_yBPlus} TC điểm B+ để đạt làm tròn <b>3.60</b>.</div>
    </div>

    <div class="scenario-card">
      <div class="scenario-title">
        <span>🛡️ Kịch bản 2: Xuất sắc An Toàn (Lá chắn rủi ro)</span>
        <span style="color:var(--accent-cyan);">ĐTB 4.0: ${s3_avg.toFixed(3)}</span>
      </div>
      <div class="scenario-formula">${formatCreditFormula(s3_xA, s3_yBPlus, 0, 0)}</div>
      <div class="scenario-desc">Thêm ${s3_xA - s1_xA} TC điểm A dự phòng khi gặp 1-2 môn khó bị rớt xuống điểm B.</div>
    </div>

    <div class="scenario-card">
      <div class="scenario-title">
        <span>👑 Kịch bản 3: Bứt phá Thủ khoa (GPA ≥ 3.80)</span>
        <span style="color:var(--accent-purple);">ĐTB 4.0: ${((4.0 * totalFutureTC) / totalFutureTC).toFixed(3)}</span>
      </div>
      <div class="scenario-formula">${formatCreditFormula(totalFutureTC, 0, 0, 0)}</div>
      <div class="scenario-desc">Phấn đấu đạt điểm A cho toàn bộ ${totalFutureTC} TC còn lại để tốt nghiệp loại Xuất Sắc Top đầu.</div>
    </div>

    <!-- Custom Credit Interactive Builder -->
    <div class="scenarios-header" style="margin-top:20px;">
      <i class="fas fa-calculator" style="color:var(--accent-amber);"></i>
      <span>Tự Cân Đo Đăng Đếm Số Tín Chỉ Cá Nhân:</span>
    </div>

    <div class="counter-grid">
      <div class="counter-item">
        <label style="color:var(--grade-a);">TC Điểm A (4.0)</label>
        <input type="number" id="customA_TC" value="${s1_xA}" min="0" max="${totalFutureTC}" oninput="recalcCustomScenario()">
      </div>
      <div class="counter-item">
        <label style="color:var(--grade-bplus);">TC Điểm B+ (3.5)</label>
        <input type="number" id="customBPlus_TC" value="${s1_yBPlus}" min="0" max="${totalFutureTC}" oninput="recalcCustomScenario()">
      </div>
      <div class="counter-item">
        <label style="color:var(--grade-b);">TC Điểm B (3.0)</label>
        <input type="number" id="customB_TC" value="0" min="0" max="${totalFutureTC}" oninput="recalcCustomScenario()">
      </div>
      <div class="counter-item">
        <label style="color:var(--grade-cplus);">TC Điểm C+ (2.5)</label>
        <input type="number" id="customCPlus_TC" value="0" min="0" max="${totalFutureTC}" oninput="recalcCustomScenario()">
      </div>
    </div>

    <div id="customScenarioResult" style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.3); border-radius:var(--radius-sm); font-size:0.85rem; text-align:center;">
      <!-- Calculated dynamically -->
    </div>
  `;
}

function recalcCustomScenario() {
  const metrics = calculateMetrics();
  const currentTC = metrics.totalTC_GPA;
  const currentGPA4 = parseFloat(metrics.gpa4);
  const targetGPA = parseFloat(document.getElementById('targetGpaInput').value);

  const tcA = parseFloat(document.getElementById('customA_TC').value) || 0;
  const tcBPlus = parseFloat(document.getElementById('customBPlus_TC').value) || 0;
  const tcB = parseFloat(document.getElementById('customB_TC').value) || 0;
  const tcCPlus = parseFloat(document.getElementById('customCPlus_TC').value) || 0;

  const totalCustomTC = tcA + tcBPlus + tcB + tcCPlus;
  const totalCustomPoints = (tcA * 4.0 + tcBPlus * 3.5 + tcB * 3.0 + tcCPlus * 2.5);

  if (totalCustomTC === 0) {
    document.getElementById('customScenarioResult').innerHTML = '<span style="color:var(--text-muted);">Nhập số tín chỉ giả định để xem GPA tốt nghiệp</span>';
    return;
  }

  const projFutureGPA = (totalCustomPoints / totalCustomTC);
  const finalGPA4 = (currentGPA4 * currentTC + totalCustomPoints) / (currentTC + totalCustomTC);
  const roundedFinalGPA4 = Math.round(finalGPA4 * 100) / 100;

  const minRequiredThreshold = Math.max(0, targetGPA - 0.005);
  const isAchieved = roundedFinalGPA4 >= targetGPA || finalGPA4 >= minRequiredThreshold;
  const badgeColor = isAchieved ? 'var(--accent-emerald)' : 'var(--accent-rose)';
  const statusIcon = isAchieved ? '<i class="fas fa-check-circle"></i> ĐẠT MỤC TIÊU' : '<i class="fas fa-times-circle"></i> CHƯA ĐẠT MỤC TIÊU';

  document.getElementById('customScenarioResult').innerHTML = `
    <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:4px;">
      Kịch bản <b>${totalCustomTC} TC</b> tương lai | GPA tương lai: <b>${projFutureGPA.toFixed(3)}</b>
    </div>
    <div style="font-size:1.05rem; font-weight:800; color:${badgeColor};">
      GPA Tốt Nghiệp: ${finalGPA4.toFixed(3)} <span style="font-size:0.85rem; font-weight:600; opacity:0.9;">(Làm tròn: <b>${roundedFinalGPA4.toFixed(2)}</b>)</span>
    </div>
    <div style="font-size:0.8rem; font-weight:700; color:${badgeColor}; margin-top:2px;">
      ${statusIcon} (Mục tiêu: ${targetGPA.toFixed(2)})
    </div>
  `;
}

function calculateTargetGPA() {
  const targetGPA = parseFloat(document.getElementById('targetGpaInput').value);
  const futureTC = parseFloat(document.getElementById('futureTcInput').value);
  const resultElem = document.getElementById('simResult');
  
  if (isNaN(targetGPA) || isNaN(futureTC) || futureTC <= 0) {
    resultElem.innerHTML = '<h4>Nhập thông tin mục tiêu</h4><p style="font-size:0.9rem; color:var(--text-muted);">Nhập GPA mục tiêu & số tín chỉ còn lại</p>';
    return;
  }

  const metrics = calculateMetrics();
  const currentTC = metrics.totalTC_GPA;
  const currentGPA4 = parseFloat(metrics.gpa4);

  // Accounting for rounding from 3rd decimal place (>= 0.005 rounds up to 0.01)
  // Example: 3.595 rounds up to 3.600
  const minTargetTotalGPA = Math.max(0, targetGPA - 0.005);
  const requiredTotalPoints = minTargetTotalGPA * (currentTC + futureTC);
  const currentTotalPoints = currentGPA4 * currentTC;
  const neededGPA4 = (requiredTotalPoints - currentTotalPoints) / futureTC;

  if (neededGPA4 > 4.0) {
    resultElem.innerHTML = `
      <h4 style="color: var(--accent-rose);"><i class="fas fa-exclamation-triangle"></i> Không khả thi</h4>
      <p style="font-size: 1.1rem; color: var(--accent-rose);">Cần GPA hệ 4 trung bình: ${neededGPA4.toFixed(3)} (> 4.0)</p>
    `;
  } else if (neededGPA4 < 0) {
    resultElem.innerHTML = `
      <h4 style="color: var(--accent-emerald);"><i class="fas fa-check-circle"></i> Rất dễ dàng</h4>
      <p style="font-size: 1.1rem; color: var(--accent-emerald);">Bạn đã đạt hoặc vượt mục tiêu này!</p>
    `;
  } else {
    let letterReq = 'A (4.0)';
    if (neededGPA4 <= 2.0) letterReq = 'C (2.0)';
    else if (neededGPA4 <= 2.5) letterReq = 'C+ (2.5)';
    else if (neededGPA4 <= 3.0) letterReq = 'B (3.0)';
    else if (neededGPA4 <= 3.5) letterReq = 'B+ (3.5)';

    const scenariosHtml = generateScenarios(neededGPA4, futureTC, currentTC, currentGPA4, targetGPA);

    resultElem.innerHTML = `
      <h4><i class="fas fa-bullseye"></i> GPA 4 Cần Đạt (Tính Cả Làm Tròn)</h4>
      <p>${neededGPA4.toFixed(3)} / 4.0</p>
      <div style="font-size:0.775rem; color:var(--text-secondary); margin-top:4px;">
        Tương đương trung bình khoảng điểm <b>${letterReq}</b>.<br>
        <i class="fas fa-info-circle" style="color:var(--accent-cyan);"></i> Đã tính quy tắc làm tròn từ số thập phân thứ 3 ($\ge 0.005$ làm tròn lên 0.01). ĐTB tổng kết đạt <b>${minTargetTotalGPA.toFixed(3)}</b> sẽ tự động được làm tròn thành <b>${targetGPA.toFixed(2)}</b>.
      </div>
      ${scenariosHtml}
    `;

    setTimeout(() => recalcCustomScenario(), 50);
  }
}

// Add New Course Modal
function openAddCourseModal() {
  document.getElementById('addCourseModal').classList.add('active');
}

function closeAddCourseModal() {
  document.getElementById('addCourseModal').classList.remove('active');
}

function submitNewCourse(e) {
  e.preventDefault();
  const code = document.getElementById('newCode').value.trim() || 'MH' + Math.floor(Math.random() * 1000);
  const name = document.getElementById('newName').value.trim();
  const tc = parseFloat(document.getElementById('newTc').value) || 3;
  const score10 = document.getElementById('newScore').value !== '' ? parseFloat(document.getElementById('newScore').value) : null;
  const block = document.getElementById('newBlock').value || '(12) BATBUOC_COSONGANH';

  if (!name) {
    alert('Vui lòng nhập tên môn học!');
    return;
  }

  const newCourse = {
    id: 'c_custom_' + Date.now(),
    code,
    name,
    tc,
    score10,
    block,
    type: 'BB',
    passed: score10 >= 5.0,
    enabled: true
  };

  courses.unshift(newCourse);
  saveData();
  closeAddCourseModal();
  renderApp();
  
  document.getElementById('newCode').value = '';
  document.getElementById('newName').value = '';
  document.getElementById('newScore').value = '';
}

function resetToDefaultData() {
  if (confirm('Bạn có chắc chắn muốn khôi phục lại dữ liệu môn học ban đầu từ file Excel không? Mọi thay đổi điểm số cá nhân sẽ bị xóa.')) {
    localStorage.removeItem('user_courses_v2');
    localStorage.removeItem('user_courses_v3');
    courses = JSON.parse(JSON.stringify(INITIAL_COURSES));
    courses.forEach((c, idx) => {
      c.id = 'c_' + (idx + 1) + '_' + Date.now();
      c.enabled = true;
    });
    saveData();
    renderApp();
  }
}

// Master Render
function renderApp(fullTableRender = true) {
  renderMetrics();
  renderBlocksSidebar();
  if (fullTableRender) {
    renderTable();
  }
  calculateTargetGPA();
}

// Excel File Upload & Client-Side Parser Logic
function handleExcelUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  parseAndLoadExcelFile(file);
  event.target.value = ''; // reset input
}

function parseAndLoadExcelFile(file) {
  if (typeof XLSX === 'undefined') {
    alert("Thư viện SheetJS chưa được tải. Vui lòng sử dụng file python parse_excel.py hoặc kiểm tra kết nối mạng!");
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      
      const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      if (!rawRows || rawRows.length < 2) {
        alert("File Excel không chứa dữ liệu hợp lệ!");
        return;
      }

      const headers = rawRows[0].map(h => String(h || '').trim());
      
      function getColIdx(possibleNames) {
        for (let name of possibleNames) {
          for (let i = 0; i < headers.length; i++) {
            if (headers[i].toLowerCase().includes(name.toLowerCase())) {
              return i;
            }
          }
        }
        return -1;
      }

      const idx_stt = getColIdx(['stt']);
      const idx_student_id = getColIdx(['mã sinh viên', 'msv', 'student_id']);
      const idx_class_code = getColIdx(['mã lớp', 'lớp', 'class']);
      const idx_block = getColIdx(['khối kiến thức', 'khoi kien thuc', 'khối']);
      const idx_type = getColIdx(['bb/tc', 'loại', 'type']);
      const idx_req_tc = getColIdx(['số tc y/c', 'so tc y/c', 'tc yêu cầu']);
      const idx_code = getColIdx(['mã môn học', 'mã môn', 'ma mon']);
      const idx_name = getColIdx(['tên môn học', 'tên môn', 'ten mon']);
      const idx_tc = getColIdx(['số tín chỉ', 'số tc', 'stc', 'tín chỉ']);
      const idx_score10 = getColIdx(['điểm số', 'diem so', 'điểm 10', 'diem10']);
      const idx_grade_char = getColIdx(['điểm chữ', 'diem chu', 'grade']);
      const idx_passed = getColIdx(['điểm đạt', 'đạt', 'passed']);
      const idx_xet_tctd = getColIdx(['xét tctd', 'xet tctd', 'tctd']);

      let newCourses = [];
      let newBlockReqs = {};
      let studentId = "";
      let classCode = "";

      for (let i = 1; i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || row.length === 0) continue;

        function getVal(idx, def = "") {
          return (idx !== -1 && idx < row.length && row[idx] !== undefined && row[idx] !== null) ? String(row[idx]).trim() : def;
        }

        const code = getVal(idx_code);
        const name = getVal(idx_name);
        if (!code && !name) continue;

        const stt = getVal(idx_stt, String(i));
        const msv = getVal(idx_student_id);
        const mlop = getVal(idx_class_code);
        const block = getVal(idx_block, "Khác");
        const type = getVal(idx_type, "BB");
        const req_tc_val = parseFloat(getVal(idx_req_tc, "0")) || 0;
        const tc_val = parseFloat(getVal(idx_tc, "0")) || 0;
        const score_str = getVal(idx_score10, "");
        const score10 = score_str !== "" ? parseFloat(score_str) : null;
        const gradeChar = getVal(idx_grade_char, "");
        const passed_str = getVal(idx_passed, "1");
        const xet_tctd_str = getVal(idx_xet_tctd, "");

        if (msv && !studentId) studentId = msv;
        if (mlop && !classCode) classCode = mlop;

        if (block && !newBlockReqs[block]) {
          newBlockReqs[block] = { req_tc: req_tc_val };
        }

        const passed = (passed_str === "1" || passed_str.toLowerCase() === "true");
        const xetTCTD = (xet_tctd_str.toUpperCase() === "X" || xet_tctd_str.toLowerCase() === "true");

        newCourses.push({
          id: 'c_' + i + '_' + Date.now(),
          stt,
          block,
          type,
          code,
          name,
          tc: tc_val,
          score10,
          gradeChar,
          passed,
          xetTCTD,
          enabled: true
        });
      }

      if (newCourses.length === 0) {
        alert("Không tìm thấy môn học hợp lệ nào trong file Excel!");
        return;
      }

      // Update state
      courses = newCourses;
      if (Object.keys(newBlockReqs).length > 0) {
        blockRequirements = newBlockReqs;
      }

      if (typeof STUDENT_INFO !== 'undefined' && STUDENT_INFO) {
        if (studentId) STUDENT_INFO.studentId = studentId;
        if (classCode) STUDENT_INFO.classCode = classCode;
      }

      saveData();
      renderStudentInfo();
      populateFilterOptions();
      renderApp();

      alert(`🎉 Đã tự động phân tích & nạp thành công ${courses.length} môn học từ file "${file.name}"!`);
    } catch (err) {
      console.error(err);
      alert("Đã xảy ra lỗi khi đọc file Excel: " + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

function setupDragAndDrop() {
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        parseAndLoadExcelFile(file);
      }
    }
  });
}

// Global Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  initData();
  setupDragAndDrop();
  
  document.getElementById('searchInput').addEventListener('input', () => renderTable());
  document.getElementById('blockFilter').addEventListener('change', () => renderTable());
  
  const statusFilterEl = document.getElementById('statusFilter');
  if (statusFilterEl) {
    statusFilterEl.addEventListener('change', () => renderTable());
  }

  const sortSelectEl = document.getElementById('sortSelect');
  if (sortSelectEl) {
    sortSelectEl.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'default') {
        currentSort = { column: 'default', direction: 'asc' };
      } else {
        const parts = val.split('_');
        currentSort = { column: parts[0], direction: parts[1] };
      }
      renderTable();
    });
  }

  document.getElementById('targetGpaInput').addEventListener('input', calculateTargetGPA);
  document.getElementById('futureTcInput').addEventListener('input', calculateTargetGPA);
});
