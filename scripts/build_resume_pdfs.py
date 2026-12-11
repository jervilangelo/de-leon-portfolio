"""Build the three portfolio PDFs with ReportLab and Windows Calibri fonts.

Run: python scripts/build_resume_pdfs.py [output-directory]
"""
import os
import sys
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate

FONT_DIR = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"
pdfmetrics.registerFont(TTFont("Calibri", str(FONT_DIR / "calibri.ttf")))
pdfmetrics.registerFont(TTFont("Calibri-Bold", str(FONT_DIR / "calibrib.ttf")))
pdfmetrics.registerFontFamily("Calibri", normal="Calibri", bold="Calibri-Bold")

NAME = "Jervil Angelo D. De Leon"
HEADLINE = "IT Support Professional | Cloud Engineering | 2x AWS Certified"
EMAIL = "deleonangelojervil@gmail.com"
SITE = "jervilangelo.online"
SUMMARY = (
    "IT support professional moving into cloud engineering, with experience in enterprise HRIS customer "
    "support, IT infrastructure, networking, and onsite hardware and OS repair. Designs, builds, and "
    "operates personal AWS projects using Terraform, serverless architecture, disaster recovery, and incident response."
)
SKILLS = (
    ("AWS", "Lambda, API Gateway, DynamoDB, Cognito, SQS, SES, SNS, EventBridge, CloudWatch, IAM, "
     "S3, Route 53, KMS, Amplify, EC2, VPC, Systems Manager, IAM Identity Center, AWS Budgets"),
    ("Infrastructure as Code (IaC) and CI/CD", "Terraform (modules, remote state, terraform test), "
     "GitHub Actions (OIDC), Checkov, TFLint, Trivy, Playwright, Git"),
    ("Networking", "TCP/IP, DNS (Route 53, DNSSEC, SPF/DKIM/DMARC), DHCP, subnetting, routing, "
     "security groups, VPC endpoints"),
    ("Systems and scripting", "Linux (Amazon Linux 2023), Windows Server, Nginx, Python, TypeScript, "
     "Bash, PowerShell, C#, REST APIs"),
)
CERTIFICATIONS = (
    "AWS Certified Cloud Practitioner | AWS Certified AI Practitioner",
    "Fortinet NSE 1–3 – Network Security Associate",
    "Cisco: CCNA Introduction to Networks (ITN), Switching, Routing and Wireless Essentials (SRWE), CyberOps",
    "Google IT Support Professional Certificate",
    "Atlassian: Jira Service Management with AI Fundamentals",
    "Oracle Cloud Infrastructure Architect Associate",
    "Oracle Cloud Infrastructure Foundations Associate | Oracle Cloud Infrastructure AI Foundations Associate",
)
EDUCATION = "BS Information Technology, Major in Animation and Game Development"
HRIS = "HRIS Technical Support (Level 1)"
FIELD = "Field / Onsite Engineer"
JOBS = (
    (HRIS, "First Maritime Shared Services / PTC Group, Makati | Jul 2026 – Present", (
        "Provide first-line support for seafarers and office staff, resolving technical incidents, system "
        "configuration issues, and workflow conflicts. Escalate complex cases to Level 2 support and vendor teams.",
        "Participate in business process validation, requirements gathering, data validation, issue tracking, "
        "and user acceptance testing (UAT).",
    )),
    (FIELD, "HP Service Center / Actionlabs IT Services Phils Corp, Makati | May 2025 – Nov 2025", (
        "Managed multiple daily service tickets across client sites, diagnosing hardware, software, OS, and "
        "peripheral issues on HP laptops, workstations, printers, and POS systems.",
        "Serviced commercial laptops in bulk for corporate clients to minimize disruptions. Replaced "
        "components and restored systems during onsite repairs.",
    )),
)
RESOLVE = "Resolve: Serverless Platform on AWS"
BAYANIHAN = "BayanihanDR: AWS Disaster Recovery with Terraform"
OPSENTRA = "Opsentra: AWS Incident Response Platform"
RESOLVE_API = (
    "Built a backend for a browser extension and Next.js dashboard using API Gateway HTTP API "
    "(35 routes, 32 protected by a Cognito JWT authorizer), Node.js 22 on Lambda, and single-table DynamoDB."
)
RECOVERY = (
    "Recovered the application in 5 min 29 s with 26 s of data loss against a 30 min recovery time "
    "objective (RTO) and 60 min recovery point objective (RPO). All 10 post-recovery checks passed "
    "using synthetic data."
)
INCIDENTS = (
    "Routed CloudWatch alarms through EventBridge to Lambda, which records one deduplicated DynamoDB "
    "incident and sends one SNS alert. A reconciler runs every 2 minutes to catch missed events."
)
PROJECTS = (
    (RESOLVE, "Terraform, Lambda, API Gateway, DynamoDB, Cognito, SQS, SES, EventBridge, CloudWatch, "
     "Amplify, GitHub Actions", (
        "Free Christian browser extension with BantayDNS website protection, on-device AI Blur, and "
        "Focus Mode. The extension requires no account.",
        RESOLVE_API,
    )),
    (BAYANIHAN, "Terraform, EC2, S3, VPC, IAM, IAM Identity Center, Systems Manager, GitHub Actions, "
     "PostgreSQL 16, FastAPI", (
        "Built an AWS disaster recovery setup for Philippine small businesses using Terraform, verified "
        "backups, automated recovery, and GitHub Actions CI/CD.",
        RECOVERY,
    )),
    (OPSENTRA, "Lambda, EventBridge, CloudWatch, DynamoDB, SNS, Systems Manager, Cognito, API Gateway, Terraform", (
        "Built a visual CloudOps command center to monitor AWS infrastructure, track resources, and manage "
        "incidents. A Lambda probe checks a disposable EC2 and Nginx lab every minute.",
        INCIDENTS,
    )),
)


def link(url, label):
    return f'<link href="{url}">{escape(label)}</link>'


class Document:
    def __init__(self, *, styled, detailed=False):
        self.story = []
        self.styled = styled
        accent = colors.HexColor("#1F3A5F") if styled else colors.black
        body = 12 if detailed else 10
        self.body = ParagraphStyle("body", fontName="Calibri", fontSize=body,
                                   leading=body * (1.3 if detailed else 1.14))
        self.heading = ParagraphStyle(
            "heading", parent=self.body, fontName="Calibri-Bold", textColor=accent,
            fontSize=14 if detailed else 12, leading=17 if detailed else 14,
            spaceBefore=12 if detailed else 6, spaceAfter=3, keepWithNext=True,
        )
        self.title = ParagraphStyle(
            "title", parent=self.body, fontName="Calibri-Bold", textColor=accent,
            fontSize=23 if styled else 18, leading=28 if styled else 21,
        )
        self.entry = ParagraphStyle(
            "entry", parent=self.body, spaceBefore=8 if detailed else 3, keepWithNext=True,
        )
        self.bullet = ParagraphStyle(
            "bullet", parent=self.body, leftIndent=11, bulletIndent=2,
            spaceBefore=4 if detailed else 1,
        )

    def line(self, text, style=None):
        self.story.append(Paragraph(text, style or self.body))

    def header(self, subtitle=HEADLINE):
        self.line(NAME, self.title)
        self.line(f"<b>{subtitle}</b>")
        email = link("mailto:" + EMAIL, EMAIL) if self.styled else EMAIL
        site = link("https://" + SITE, SITE) if self.styled else SITE
        self.line(f"Makati City, Philippines | +63 962 586 5208 | {email} | {site}")

    def section(self, title):
        self.line(title, self.heading)
        if self.styled:
            rule = HRFlowable(width="100%", thickness=0.6, color=self.heading.textColor, spaceAfter=3)
            rule.keepWithNext = True
            self.story.append(rule)

    def bullets(self, items):
        self.story.extend(Paragraph(escape(item), self.bullet, bulletText="•") for item in items)

    def experience(self, detailed):
        self.section("Professional Experience")
        for role, employer, bullets in JOBS:
            self.line(f"<b>{role}</b> | {employer}", self.entry)
            self.bullets(bullets if detailed or role == HRIS else (
                "Managed onsite service tickets and bulk laptop servicing. Diagnosed and repaired hardware, "
                "software, OS, and peripheral faults on HP laptops, workstations, printers, and POS systems.",
            ))

    def skills(self):
        self.section("Technical Skills")
        for label, items in SKILLS:
            self.line(f"<b>{label}:</b> {items}")

    def credentials(self):
        self.section("Certifications")
        for certification in CERTIFICATIONS:
            self.line(certification)
        self.section("Education")
        self.line(f"<b>{EDUCATION}</b>")
        self.line("FEU Institute of Technology | 2025")

    def save(self, path, title, page_size, margin):
        doc = SimpleDocTemplate(
            str(path), pagesize=page_size, leftMargin=margin, rightMargin=margin,
            topMargin=margin, bottomMargin=margin, title=f"{NAME} - {title}", author=NAME,
            subject=HEADLINE,
        )
        doc.build(self.story)


def short_projects(doc, ats):
    doc.section("Projects" if ats else "Selected AWS Projects")
    resolve_url = "getresolved.site"
    if not ats:
        resolve_url = link("https://" + resolve_url, resolve_url)
    doc.line(f"<b>{RESOLVE}</b> | {resolve_url}", doc.entry)
    doc.bullets((RESOLVE_API,))
    doc.line(f"<b>{BAYANIHAN}</b>", doc.entry)
    doc.bullets((
        "Built AWS disaster recovery for a PostgreSQL 16 and FastAPI application with Terraform, verified backups, and GitHub Actions CI/CD. " + RECOVERY,
    ))
    doc.line(f"<b>{OPSENTRA}</b>", doc.entry)
    doc.bullets(("A Lambda probe checks an EC2 and Nginx lab every minute. " + INCIDENTS,))


def resume(output, *, ats=False):
    doc = Document(styled=not ats)
    doc.header()
    doc.section("Professional Summary")
    doc.line(SUMMARY)
    if ats:
        doc.skills()
        doc.experience(detailed=False)
        short_projects(doc, ats=True)
    else:
        short_projects(doc, ats=False)
        doc.experience(detailed=False)
        doc.skills()
    doc.credentials()
    filename = "Jervil-Angelo-De-Leon-Resume-ATS.pdf" if ats else "Professional-Resume.pdf"
    title = "ATS Resume" if ats else "Professional Resume"
    doc.save(output / filename, title, A4 if ats else LETTER, 36)


def cv(output):
    doc = Document(styled=True, detailed=True)
    doc.header("Curriculum Vitae | " + HEADLINE)
    doc.section("Professional Summary")
    doc.line(SUMMARY)
    doc.experience(detailed=True)
    doc.skills()
    doc.story.append(PageBreak())
    doc.line(NAME, doc.title)
    doc.section("Cloud Projects")
    for title, stack, bullets in PROJECTS:
        start = len(doc.story)
        doc.line(f"<b>{title}</b>", doc.entry)
        if title == RESOLVE:
            doc.line(
                link("https://github.com/jervilangelo/resolve", "github.com/jervilangelo/resolve")
                + " | " + link("https://getresolved.site", "getresolved.site")
            )
        doc.line(f"<b>Technologies:</b> {stack}")
        doc.bullets(bullets)
        doc.story[start:] = [KeepTogether(doc.story[start:])]
    doc.credentials()
    doc.save(output / "Jervil-Angelo-De-Leon-CV.pdf", "Curriculum Vitae", A4, 44)


if __name__ == "__main__":
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "output" / "resume"
    output.mkdir(parents=True, exist_ok=True)
    resume(output, ats=True)
    resume(output)
    cv(output)
    print("Wrote three PDFs to", output)
