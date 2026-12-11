from pathlib import Path
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn

out=Path('portal/assets/CHiLeague_2027_Research_Proposal_Template.docx')
doc=Document()
sec=doc.sections[0]
sec.page_width=Cm(21);sec.page_height=Cm(29.7)
sec.top_margin=sec.bottom_margin=sec.left_margin=sec.right_margin=Cm(2.54)
for name in ['Normal','Title','Heading 1']:
 style=doc.styles[name];style.font.name='Times New Roman';style.font.size=Pt(12);style.font.color.rgb=RGBColor(0,0,0)
 style.paragraph_format.line_spacing=1.5
doc.styles['Title'].font.bold=True
doc.styles['Heading 1'].font.bold=True
doc.styles['Heading 1'].paragraph_format.space_before=Pt(10)
doc.styles['Heading 1'].paragraph_format.space_after=Pt(2)
doc.styles['Normal'].paragraph_format.space_after=Pt(6)
for style in doc.styles:
 for border in list(style.element.iter(qn('w:pBdr'))):border.getparent().remove(border)
 for fonts in style.element.iter(qn('w:rFonts')):
  for attr in list(fonts.attrib):
   if 'theme' in attr.lower():del fonts.attrib[attr]
p=doc.add_paragraph('CHiLeague Research 2027 Proposal Template','Title')
p.alignment=WD_ALIGN_PARAGRAPH.CENTER
for text in ['[Research title]','[Participant name or names and school or schools]','[Research advisor name]','[Science & Technology or Social Sciences]']:
 p=doc.add_paragraph(text);p.alignment=WD_ALIGN_PARAGRAPH.CENTER
doc.add_paragraph('Replace the bracketed instructions with your own text. The complete proposal must not exceed three A4 pages. Use Times New Roman 12 pt, 1.5 line spacing, 2.54 cm margins, justified body text, and APA 7 citations and references. This portal template follows the proposal sections in the official guidebook, page 9.')
sections=[
 ('Introduction','[Explain the background, the research problem or question, and your objective. Establish the connection to SDG 11 Sustainable Cities and Communities. Cite the sources supporting the proposal.]'),
 ('Proposed methodology','[Describe how you propose to answer the research question. Explain the relevant data or materials, procedures, and analysis. State the ethical and safety arrangements appropriate to the study.]'),
 ('Expected contribution','[Explain the expected contribution and its relevance to sustainable cities and communities. Describe anticipated value without presenting predicted outcomes as established results.]'),
 ('References','[List the works cited in the proposal in APA 7 format. Remove all instructions before submission.]')]
for title,text in sections:
 doc.add_paragraph(title,'Heading 1')
 p=doc.add_paragraph(text);p.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY
doc.core_properties.title='CHiLeague Research 2027 Proposal Template'
doc.core_properties.subject='Portal template following the official guidebook proposal requirements'
for paragraph in doc.paragraphs:
 for run in paragraph.runs:
  run.font.name='Times New Roman';run.font.size=Pt(12)
  run.font.color.rgb=RGBColor(0,0,0)
doc.save(out)
print(out)
