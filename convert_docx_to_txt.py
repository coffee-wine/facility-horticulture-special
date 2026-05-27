import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

def docx_to_txt(docx_path, txt_path):
    docx_path = Path(docx_path)
    txt_path = Path(txt_path)

    with zipfile.ZipFile(docx_path) as z:
        xml_content = z.read("word/document.xml")

    root = ET.fromstring(xml_content)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

    paragraphs = []
    for p in root.findall(".//w:p", ns):
        texts = []
        for t in p.findall(".//w:t", ns):
            if t.text:
                texts.append(t.text)
        line = "".join(texts).strip()
        if line:
            paragraphs.append(line)

    txt_path.write_text("\n".join(paragraphs), encoding="utf-8")

docx_to_txt("docs/功能说明文档.docx", "docs/功能说明文档.txt")
docx_to_txt("docs/需求文档.docx", "docs/需求文档.txt")

print("转换完成：")
print("docs/功能说明文档.txt")
print("docs/需求文档.txt")
