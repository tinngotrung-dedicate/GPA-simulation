import os
import sys
import json
import glob
import zipfile
import xml.etree.ElementTree as ET

# Ensure UTF-8 output on Windows console
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

def parse_xlsx(filepath):
    """
    Parses an XLSX file using standard Python zipfile and xml.etree.ElementTree.
    Returns headers and list of row values.
    """
    with zipfile.ZipFile(filepath, 'r') as z:
        # Load shared strings
        shared_strings = []
        if 'xl/sharedStrings.xml' in z.namelist():
            tree = ET.parse(z.open('xl/sharedStrings.xml'))
            root = tree.getroot()
            ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
            for si in root.findall(f'{ns}si'):
                text = ''.join([t.text for t in si.findall(f'.//{ns}t') if t.text])
                shared_strings.append(text)
        
        # Load sheet1
        sheet_tree = ET.parse(z.open('xl/worksheets/sheet1.xml'))
        sheet_root = sheet_tree.getroot()
        ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
        
        rows = []
        for row in sheet_root.findall(f'.//{ns}row'):
            row_vals = []
            for cell in row.findall(f'{ns}c'):
                val_elem = cell.find(f'{ns}v')
                val = val_elem.text if val_elem is not None else ''
                t = cell.attrib.get('t', '')
                if t == 's' and val != '':
                    try:
                        val = shared_strings[int(val)]
                    except (IndexError, ValueError):
                        pass
                row_vals.append(val.strip() if isinstance(val, str) else val)
            if any(row_vals):
                rows.append(row_vals)
        
        return rows

def process_xlsx_data(rows):
    if not rows or len(rows) < 2:
        raise ValueError("File Excel khong co du lieu hoac khong dung cau truc.")

    headers = [str(h).strip() for h in rows[0]]
    
    def get_col_idx(possible_names):
        for name in possible_names:
            for idx, h in enumerate(headers):
                if name.lower() in h.lower():
                    return idx
        return -1

    idx_stt = get_col_idx(['stt'])
    idx_student_id = get_col_idx(['mã sinh viên', 'msv', 'student_id'])
    idx_class_code = get_col_idx(['mã lớp', 'lớp', 'class'])
    idx_block = get_col_idx(['khối kiến thức', 'khoi kien thuc', 'khối'])
    idx_type = get_col_idx(['bb/tc', 'loại', 'type'])
    idx_req_tc = get_col_idx(['số tc y/c', 'so tc y/c', 'tc yêu cầu'])
    idx_code = get_col_idx(['mã môn học', 'mã môn', 'ma mon'])
    idx_name = get_col_idx(['tên môn học', 'tên môn', 'ten mon'])
    idx_tc = get_col_idx(['số tín chỉ', 'số tc', 'stc', 'tín chỉ'])
    idx_score10 = get_col_idx(['điểm số', 'diem so', 'điểm 10', 'diem10'])
    idx_grade_char = get_col_idx(['điểm chữ', 'diem chu', 'grade'])
    idx_passed = get_col_idx(['điểm đạt', 'đạt', 'passed'])
    idx_xet_tctd = get_col_idx(['xét tctd', 'xet tctd', 'tctd'])

    courses = []
    block_reqs = {}
    student_info = {"studentId": "", "classCode": "", "programName": "Chương trình KHTN / Tài năng"}
    parsed_rows_json = [["1", {f"{chr(65+i)}1": h for i, h in enumerate(headers)}]]

    for row_idx, row in enumerate(rows[1:], start=2):
        def get_val(idx, default=""):
            if idx != -1 and idx < len(row):
                return row[idx]
            return default

        code = get_val(idx_code)
        name = get_val(idx_name)
        if not code and not name:
            continue

        stt = get_val(idx_stt, str(row_idx - 1))
        student_id = get_val(idx_student_id)
        class_code = get_val(idx_class_code)
        block = get_val(idx_block, "Khác")
        course_type = get_val(idx_type, "BB")
        req_tc_str = get_val(idx_req_tc, "0")
        tc_str = get_val(idx_tc, "0")
        score10_str = get_val(idx_score10, "")
        grade_char = get_val(idx_grade_char, "")
        passed_str = get_val(idx_passed, "1")
        xet_tctd_str = get_val(idx_xet_tctd, "")

        if student_id and not student_info["studentId"]:
            student_info["studentId"] = student_id
        if class_code and not student_info["classCode"]:
            student_info["classCode"] = class_code

        try:
            req_tc = float(req_tc_str) if req_tc_str else 0
        except ValueError:
            req_tc = 0

        if block:
            if block not in block_reqs:
                block_reqs[block] = {"req_tc": req_tc}

        try:
            tc = float(tc_str) if tc_str else 0.0
        except ValueError:
            tc = 0.0

        score10 = None
        if score10_str != "" and score10_str is not None:
            try:
                score10 = float(score10_str)
            except ValueError:
                score10 = None

        passed = (passed_str == "1" or passed_str.lower() == "true") if passed_str else False
        xet_tctd = (xet_tctd_str.upper() == "X" or xet_tctd_str.lower() == "true")

        course_obj = {
            "stt": stt,
            "block": block,
            "type": course_type,
            "code": code,
            "name": name,
            "tc": tc,
            "score10": score10,
            "gradeChar": grade_char,
            "passed": passed,
            "xetTCTD": xet_tctd
        }
        courses.append(course_obj)

        row_dict = {}
        for col_i, col_val in enumerate(row):
            if col_val:
                col_letter = chr(65 + col_i) if col_i < 26 else f"A{chr(65 + col_i - 26)}"
                row_dict[f"{col_letter}{row_idx}"] = col_val
        parsed_rows_json.append([str(row_idx), row_dict])

    return student_info, block_reqs, courses, parsed_rows_json

def main():
    target_dir = os.path.dirname(os.path.abspath(__file__))
    xlsx_files = glob.glob(os.path.join(target_dir, "*.xlsx"))
    
    if not xlsx_files:
        print("[ERROR] Khong tim thay file .xlsx nao trong thu muc!")
        sys.exit(1)
    
    xlsx_path = xlsx_files[0]
    for f in xlsx_files:
        if "Mon_hoc_CTDT" in os.path.basename(f) or "CTDT" in os.path.basename(f):
            xlsx_path = f
            break

    print(f"[THONG BAO] Dang doc va giai ma bo Parser cho file: {os.path.basename(xlsx_path)}...")
    
    rows = parse_xlsx(xlsx_path)
    student_info, block_reqs, courses, parsed_rows_json = process_xlsx_data(rows)

    # 1. Save courses.json
    courses_json_path = os.path.join(target_dir, "courses.json")
    with open(courses_json_path, "w", encoding="utf-8") as f:
        json.dump(courses, f, ensure_ascii=False, indent=2)
    print(f"[SUCCESS] Da tao file: {os.path.basename(courses_json_path)} ({len(courses)} mon hoc)")

    # 2. Save parsed_data.json
    parsed_json_path = os.path.join(target_dir, "parsed_data.json")
    with open(parsed_json_path, "w", encoding="utf-8") as f:
        json.dump(parsed_rows_json, f, ensure_ascii=False, indent=2)
    print(f"[SUCCESS] Da tao file: {os.path.basename(parsed_json_path)}")

    # 3. Save data.js
    data_js_path = os.path.join(target_dir, "data.js")
    js_content = f"// Autogenerated by parse_excel.py\n"
    js_content += f"const STUDENT_INFO = {json.dumps(student_info, ensure_ascii=False, indent=2)};\n\n"
    js_content += f"const INITIAL_BLOCK_REQ = {json.dumps(block_reqs, ensure_ascii=False, indent=2)};\n\n"
    js_content += f"const INITIAL_COURSES = {json.dumps(courses, ensure_ascii=False, indent=2)};\n"
    
    with open(data_js_path, "w", encoding="utf-8") as f:
        f.write(js_content)
    print(f"[SUCCESS] Da tao/cap nhat file: {os.path.basename(data_js_path)}")
    print("\n>>> TAT CA DU LIEU DA DUOC DONG GOI HOAN HAO! <<<")

if __name__ == "__main__":
    main()
