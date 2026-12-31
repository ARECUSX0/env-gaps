import os

bracket_double = os.environ["BRACKET_DOUBLE"]
bracket_single = os.environ['BRACKET_SINGLE']

get_double = os.environ.get("GET_DOUBLE")
get_single = os.environ.get('GET_SINGLE')
get_default_double = os.environ.get("GET_DEFAULT_DOUBLE", "default")
get_default_single = os.environ.get('GET_DEFAULT_SINGLE', 'default')

getenv_double = os.getenv("GETENV_DOUBLE")
getenv_single = os.getenv('GETENV_SINGLE')
getenv_default_double = os.getenv("GETENV_DEFAULT_DOUBLE", "default")
getenv_default_single = os.getenv('GETENV_DEFAULT_SINGLE', 'default')
