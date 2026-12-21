"""
Popular mutual fund houses (AMCs) shown to users.

Chosen by size only: the five largest by average assets under management for the
quarter below, in order. Not a judgement about returns or service. Refresh each
quarter from AMFI's fund-wise average AUM report.
"""

AS_OF = "July–September 2026"

POPULAR_AMCS = [
    "SBI Mutual Fund",
    "ICICI Prudential Mutual Fund",
    "HDFC Mutual Fund",
    "Nippon India Mutual Fund",
    "Kotak Mahindra Mutual Fund",
]


def amc_report_section() -> str:
    """Markdown appended to every report. Code writes it, never the language model."""
    names = "\n".join(f"- {name}" for name in POPULAR_AMCS)
    return (
        "\n\n## Popular AMCs\n\n"
        "For the fund categories above, these are the largest fund houses in India. "
        "Compare the direct plans and expense ratios of their funds before choosing.\n\n"
        f"{names}\n\n"
        f"*Listed by average assets managed, {AS_OF}, not by past returns. "
        "GoalWiser is not a SEBI-registered investment adviser. Mutual fund investments are "
        "subject to market risks; read all scheme documents.*\n"
    )
