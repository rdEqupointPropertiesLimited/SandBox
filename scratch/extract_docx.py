import docx
import sys

def get_docx_text(path):
    doc = docx.Document(path)
    fullText = []
    for para in doc.paragraphs:
        fullText.append(para.text)
    for table in doc.tables:
        for row in table.rows:
            row_text = [cell.text for cell in row.cells]
            fullText.append(' | '.join(row_text))
    return '\n'.join(fullText)

if __name__ == "__main__":
    if len(sys.argv) > 2:
        text = get_docx_text(sys.argv[1])
        with open(sys.argv[2], "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Text extracted to {sys.argv[2]}")
    else:
        print("Usage: python extract_docx.py <path_to_docx> <output_txt>")
