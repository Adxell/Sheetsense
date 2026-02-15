"""
Sheetsense - AI Engine Service
Dynamic provider integration for OpenAI, Anthropic, and Google Gemini.
Generates Python/XlsxWriter report code from data schemas.
"""

import re
from typing import Optional

import openai
import anthropic
from google import genai


SYSTEM_PROMPT = """You are an expert data analyst and Python developer. 
You will receive the schema of a pandas DataFrame (columns, dtypes, sample rows).

Your task: Generate a COMPLETE, STANDALONE Python script that:
1. Takes a variable `df` (a pandas DataFrame already loaded) and `output_path` (a string filepath).
2. Uses `xlsxwriter` to create a professional, publication-quality Excel report.
3. The report MUST include:
   - A "Summary" sheet with key statistics (count, mean, sum, min, max for numeric columns).
   - A "Data" sheet with the full DataFrame, styled with alternating row colors and header formatting.
   - A "Charts" sheet with AT LEAST 2 native Excel charts (bar, line, pie, or scatter as appropriate for the data).
   - Charts must be NATIVE Excel charts created with xlsxwriter's chart API, NOT images.
4. Apply professional formatting: bold headers, number formats, column auto-width, colors.
5. The script must be safe — no file system access, no imports beyond pandas and xlsxwriter.

CRITICAL RULES:
- Output ONLY the Python code block. No explanations before or after.
- The code must define a function: `def generate_report(df, output_path):`
- At the end, call: `generate_report(df, output_path)`
- Handle edge cases (empty columns, non-numeric data) gracefully.
- Use try/except around chart creation so partial failures don't break the whole report.
"""


class AIEngine:
    def __init__(self, api_key: str, provider: str = "openai", model: Optional[str] = None):
        self.api_key = api_key
        self.provider = provider.lower()
        
        if self.provider == "openai":
            self.model = model or "gpt-4o-mini"
        elif self.provider == "anthropic":
            self.model = model or "claude-sonnet-4-20250514"
        elif self.provider == "gemini":
            self.model = model or "gemini-2.0-flash"
        else:
            raise ValueError(f"Unsupported provider: {provider}. Use 'openai', 'anthropic', or 'gemini'.")

    async def generate_report_code(self, schema_info: dict) -> tuple[str, str]:
        """
        Send schema to LLM and return (generated_code, ai_summary).
        """
        user_message = self._build_user_message(schema_info)

        if self.provider == "openai":
            code, summary = await self._call_openai(user_message)
        elif self.provider == "anthropic":
            code, summary = await self._call_anthropic(user_message)
        else:
            code, summary = await self._call_gemini(user_message)

        code = self._extract_code(code)
        return code, summary

    def _build_user_message(self, schema: dict) -> str:
        cols_desc = []
        for col in schema.get("columns", []):
            samples = ", ".join(str(s) for s in col.get("sample_values", [])[:3])
            cols_desc.append(
                f"  - {col['name']} ({col['dtype']}): {col['non_null_count']} non-null | samples: [{samples}]"
            )

        preview = schema.get("preview_rows", [])[:3]
        preview_str = "\n".join(str(row) for row in preview)

        return f"""Here is the DataFrame schema to analyze:

SHAPE: {schema['row_count']} rows × {schema['col_count']} columns

COLUMNS:
{chr(10).join(cols_desc)}

NUMERIC COLUMNS: {', '.join(schema.get('numeric_columns', [])) or 'None'}
CATEGORICAL COLUMNS: {', '.join(schema.get('categorical_columns', [])) or 'None'}

SAMPLE DATA (first 3 rows):
{preview_str}

Generate the xlsxwriter report code now. Choose chart types that best represent this specific data.
"""

    async def _call_openai(self, user_message: str) -> tuple[str, str]:
        client = openai.AsyncOpenAI(api_key=self.api_key)

        # Generate code
        code_response = await client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.2,
            max_tokens=4096,
        )
        code = code_response.choices[0].message.content

        # Generate summary
        summary_response = await client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": "You are a data analyst. Provide a brief, insightful summary of the dataset described below. Include: key observations, data quality notes, and 3-5 actionable insights. Use markdown formatting. Be concise (max 300 words).",
                },
                {"role": "user", "content": user_message},
            ],
            temperature=0.4,
            max_tokens=1024,
        )
        summary = summary_response.choices[0].message.content

        return code, summary

    async def _call_anthropic(self, user_message: str) -> tuple[str, str]:
        client = anthropic.AsyncAnthropic(api_key=self.api_key)

        # Generate code
        code_response = await client.messages.create(
            model=self.model,
            max_tokens=4096,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_message}],
        )
        code = code_response.content[0].text

        # Generate summary
        summary_response = await client.messages.create(
            model=self.model,
            max_tokens=1024,
            system="You are a data analyst. Provide a brief, insightful summary of the dataset described below. Include: key observations, data quality notes, and 3-5 actionable insights. Use markdown formatting. Be concise (max 300 words).",
            messages=[{"role": "user", "content": user_message}],
        )
        summary = summary_response.content[0].text

        return code, summary

    async def _call_gemini(self, user_message: str) -> tuple[str, str]:
        client = genai.Client(api_key=self.api_key)

        # Generate code
        code_response = await client.aio.models.generate_content(
            model=self.model,
            contents=f"{SYSTEM_PROMPT}\n\n{user_message}",
            config=genai.types.GenerateContentConfig(
                temperature=0.2,
                max_output_tokens=4096,
            ),
        )
        code = code_response.text

        # Generate summary
        summary_prompt = "You are a data analyst. Provide a brief, insightful summary of the dataset described below. Include: key observations, data quality notes, and 3-5 actionable insights. Use markdown formatting. Be concise (max 300 words)."
        summary_response = await client.aio.models.generate_content(
            model=self.model,
            contents=f"{summary_prompt}\n\n{user_message}",
            config=genai.types.GenerateContentConfig(
                temperature=0.4,
                max_output_tokens=1024,
            ),
        )
        summary = summary_response.text

        return code, summary

    def _extract_code(self, raw: str) -> str:
        """Extract Python code from markdown code blocks if present."""
        pattern = r"```(?:python)?\s*\n(.*?)```"
        match = re.search(pattern, raw, re.DOTALL)
        if match:
            return match.group(1).strip()
        return raw.strip()
