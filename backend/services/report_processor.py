"""
Sheetsense - Report Processor Service
Handles file analysis with Pandas and safe execution of AI-generated code.
"""

import io
import logging
from pathlib import Path

import pandas as pd

logger = logging.getLogger(__name__)


class ReportProcessor:
    def __init__(self, exports_dir: Path):
        self.exports_dir = exports_dir

    def analyze_file(self, file_bytes: bytes, filename: str) -> tuple[pd.DataFrame, dict]:
        """Read uploaded file and extract schema information."""
        buffer = io.BytesIO(file_bytes)

        if filename.endswith(".csv"):
            df = pd.read_csv(buffer)
        else:
            df = pd.read_excel(buffer, engine="openpyxl")

        # Build schema info
        numeric_cols = df.select_dtypes(include=["number"]).columns.tolist()
        categorical_cols = df.select_dtypes(include=["object", "category", "bool"]).columns.tolist()

        columns = []
        for col in df.columns:
            sample_vals = df[col].dropna().head(5).astype(str).tolist()
            columns.append({
                "name": str(col),
                "dtype": str(df[col].dtype),
                "non_null_count": int(df[col].notna().sum()),
                "sample_values": sample_vals,
            })

        # Preview rows (first 5)
        preview = df.head(5).fillna("").to_dict(orient="records")
        # Convert any non-serializable types
        clean_preview = []
        for row in preview:
            clean_row = {}
            for k, v in row.items():
                try:
                    clean_row[str(k)] = str(v) if not isinstance(v, (int, float, str, bool)) else v
                except Exception:
                    clean_row[str(k)] = str(v)
            clean_preview.append(clean_row)

        schema_info = {
            "columns": columns,
            "row_count": len(df),
            "col_count": len(df.columns),
            "preview_rows": clean_preview,
            "numeric_columns": numeric_cols,
            "categorical_columns": categorical_cols,
        }

        return df, schema_info

    def execute_report_code(self, code: str, df: pd.DataFrame, output_path: Path) -> dict:
        """
        Execute AI-generated code in a restricted environment.
        Only pandas and xlsxwriter are available.
        """
        # Restricted globals — only safe modules
        import xlsxwriter
        import numpy as np

        restricted_globals = {
            "__builtins__": {
                "range": range,
                "len": len,
                "str": str,
                "int": int,
                "float": float,
                "bool": bool,
                "list": list,
                "dict": dict,
                "tuple": tuple,
                "set": set,
                "enumerate": enumerate,
                "zip": zip,
                "map": map,
                "filter": filter,
                "sorted": sorted,
                "min": min,
                "max": max,
                "sum": sum,
                "abs": abs,
                "round": round,
                "isinstance": isinstance,
                "type": type,
                "hasattr": hasattr,
                "getattr": getattr,
                "print": print,
                "ValueError": ValueError,
                "TypeError": TypeError,
                "KeyError": KeyError,
                "IndexError": IndexError,
                "Exception": Exception,
                "True": True,
                "False": False,
                "None": None,
            },
            "pd": pd,
            "pandas": pd,
            "np": np,
            "numpy": np,
            "xlsxwriter": xlsxwriter,
            "df": df.copy(),
            "output_path": str(output_path),
        }

        restricted_locals = {}

        try:
            exec(code, restricted_globals, restricted_locals)
            
            # Verify the file was created
            if output_path.exists() and output_path.stat().st_size > 0:
                return {"success": True}
            else:
                return {
                    "success": False,
                    "error": "Code executed but no output file was generated.",
                }
        except Exception as e:
            logger.exception("Report code execution failed")
            return {
                "success": False,
                "error": f"{type(e).__name__}: {str(e)}",
            }
